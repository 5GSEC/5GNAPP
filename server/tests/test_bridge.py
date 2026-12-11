"""The dashboard endpoints served from MobiBridge, checked against the old sdl_apis code."""

import json

import pytest

import napp_bridge
import server
from MobiLLM.tools import sdl_apis


def legacy(data):
    """The old API's output as Flask sent it, with whitespace trimmed: the old parser
    kept padding and the line's "\\n" (status "1\\n", nas_msg " "); MobiBridge trims both."""

    def trim(value):
        if isinstance(value, dict):
            return {k: trim(v) for k, v in value.items()}
        if isinstance(value, list):
            return [trim(v) for v in value]
        return value.strip() if isinstance(value, str) else value

    return trim(json.loads(json.dumps(data)))  # json round trip: int keys -> strings


def test_simulation_uses_mobibridge_everywhere():
    assert server.data_sources() == {
        "telemetry": "mobibridge",
        "services": "mobibridge",
        "xapp_actions": "mobibridge",
    }


def test_network_matches_the_old_api(client):
    new = client.get("/fetchSdlData").get_json()
    assert new == legacy(sdl_apis.fetch_sdl_data_osc())


def test_connected_cells_report_status_1(client):
    # The old API sent "1\n", so the UI's status === "1" check failed for some cells.
    network = client.get("/fetchSdlData").get_json()
    assert {cell["status"] for cell in network.values()} <= {"1", "2"}


def test_events_match_the_old_api_apart_from_active(client):
    new = client.get("/fetchSdlEventData").get_json()
    old = legacy(sdl_apis.fetch_sdl_event_data_osc())

    def without_active(events):
        return {k: {f: v for f, v in e.items() if f != "active"} for k, e in events.items()}

    assert without_active(new) == without_active(old)


def test_events_are_inactive_once_their_ue_is_gone(client, bridge, monkeypatch):
    first = next(iter(bridge.telemetry.events()))
    network = bridge.network()
    network.cells[first.cell_id].ues.pop(first.ue_id, None)
    monkeypatch.setattr(bridge, "network", lambda: network)
    events = client.get("/fetchSdlEventData").get_json()
    gone = [
        e
        for e in events.values()
        if (e["cellID"], e["ueID"]) == (str(first.cell_id), str(first.ue_id))
    ]
    assert gone and not any(e["active"] for e in gone)


def test_services_match_the_old_api(client):
    assert client.get("/fetchServiceStatus").get_json() == sdl_apis.fetch_service_status_osc()


def test_time_series_counts_each_poll(client):
    client.get("/fetchSdlData")
    client.get("/fetchSdlEventData")
    series = client.get("/fetchTimeSeriesData").get_json()
    network = client.get("/fetchSdlData").get_json()
    connected = [c for c in network.values() if c["status"] == "1"]
    assert list(series["active_bs"].values()) == [len(connected)]
    assert list(series["active_ue"].values()) == [sum(len(c["ue"]) for c in connected)]
    assert list(series["total_event"].values()) == [7]


def test_deploy_and_undeploy_change_service_status(client):
    assert client.post("/unDeployXapp", json={"xapp_name": "MobiWatch xApp"}).status_code == 200
    assert client.get("/fetchServiceStatus").get_json()["MobiWatch xApp"] == ""

    assert client.post("/deployXapp", json={"xapp_name": "MobiWatch"}).status_code == 200
    status = client.get("/fetchServiceStatus").get_json()["MobiWatch xApp"]
    assert status.split(";")[2] == "Running"


@pytest.mark.parametrize("path", ["/buildXapp", "/deployXapp", "/unDeployXapp"])
def test_unknown_xapp_is_rejected(client, path):
    res = client.post(path, json={"xapp_name": "rm -rf /"})
    assert res.status_code == 400
    assert res.get_json()["error"] == "Invalid xapp_name"


def test_dashboard_actions_are_audited_as_the_person(client, tmp_path):
    client.post("/buildXapp", json={"xapp_name": "MobieXpert"})
    client.post("/deployXapp", json={"xapp_name": "MobieXpert"})
    records = [json.loads(line) for line in (tmp_path / "audit.jsonl").read_text().splitlines()]
    assert [r["operation"] for r in records] == ["build_xapp", "deploy_xapp"]
    assert records[1]["actor"] == "dashboard"
    assert records[1]["approved_by"] == "dashboard-user"
    assert all(r["ok"] for r in records)


def test_adapter_errors_become_500(client, bridge, monkeypatch):
    def broken(name):
        raise NotImplementedError("not yet")

    monkeypatch.setattr(bridge.xapps, "deploy", broken)
    res = client.post("/deployXapp", json={"xapp_name": "MobieXpert"})
    assert res.status_code == 500
    assert res.get_json()["error"] == "not yet"


def test_services_show_the_kubernetes_status_text():
    from mobibridge.models import ServiceStatus, XAppState

    crashing = ServiceStatus(
        name="MobieXpert xApp",
        state=XAppState.FAILED,
        reason="CrashLoopBackOff",
        pod="ricxapp-mobiexpert-xapp-1",
        ready="0/1",
        restarts=12,
        age="5m",
    )
    unknown_reason = ServiceStatus(name="MobiWatch xApp", state=XAppState.PENDING)
    assert napp_bridge.services_json([crashing, unknown_reason]) == {
        "MobieXpert xApp": "ricxapp-mobiexpert-xapp-1;0/1;CrashLoopBackOff;12;5m",
        "MobiWatch xApp": ";;ContainerCreating;;",
    }


# ------------------------------------------------- live cluster (SIMULATION_MODE=false)


class LiveXApps:
    """Stands in for MobiBridge's OSC xApp adapter (pod status from Kubernetes)."""

    def __init__(self, error=None):
        self.error = error

    def catalog(self):
        from mobibridge.models import DEFAULT_XAPPS

        return list(DEFAULT_XAPPS)

    def services(self):
        from mobibridge.models import ServiceStatus, XAppState

        if self.error:
            raise self.error
        return [
            ServiceStatus(
                name="E2 Manager",
                state=XAppState.RUNNING,
                reason="Running",
                pod="deployment-ricplt-e2mgr-1",
                ready="1/1",
                restarts=3,
                age="31d",
            ),
            ServiceStatus(name="MobieXpert xApp", state=XAppState.NOT_DEPLOYED),
        ]


def never_called(*args, **kwargs):
    raise AssertionError("migrated features must not call sdl_apis")


@pytest.fixture
def live(monkeypatch, bridge):
    """A live-cluster profile: OSC adapters for telemetry and xApps."""
    from mobibridge import BridgeConfig

    monkeypatch.setattr(server, "bridge_config", BridgeConfig(telemetry="osc", xapps="osc"))
    monkeypatch.setattr(bridge, "xapps", LiveXApps())
    monkeypatch.setattr(sdl_apis, "fetch_sdl_data_osc", lambda: {"from": "legacy"})
    monkeypatch.setattr(sdl_apis, "fetch_service_status_osc", never_called)
    monkeypatch.setattr(
        sdl_apis, "deploy_xapp_osc", lambda name: ({"message": f"legacy deployed {name}"}, 200)
    )
    return bridge


def test_live_status_comes_from_mobibridge(client, live):
    assert server.data_sources() == {
        "telemetry": "legacy",
        "services": "mobibridge",
        "xapp_actions": "legacy",
    }
    assert client.get("/fetchServiceStatus").get_json() == {
        "E2 Manager": "deployment-ricplt-e2mgr-1;1/1;Running;3;31d",
        "MobieXpert xApp": "",
    }


def test_live_sdl_data_and_deploys_stay_on_legacy(client, live):
    assert client.get("/fetchSdlData").get_json() == {"from": "legacy"}
    res = client.post("/deployXapp", json={"xapp_name": "MobieXpert"})
    assert res.get_json() == {"message": "legacy deployed MobieXpert"}


def test_live_status_error_is_reported(client, live, monkeypatch):
    from mobibridge.adapters.osc import KubeError

    monkeypatch.setattr(live, "xapps", LiveXApps(KubeError("no readable kubeconfig")))
    res = client.get("/fetchServiceStatus")
    assert res.status_code == 502
    assert res.get_json() == {"error": "no readable kubeconfig"}


@pytest.mark.parametrize(
    "source,unmigrated",
    [("auto", "legacy"), ("mobibridge", "mobibridge"), ("legacy", "legacy")],
)
def test_service_status_always_uses_mobibridge(client, live, monkeypatch, source, unmigrated):
    monkeypatch.setattr(server, "DATA_SOURCE", source)
    assert server.data_sources() == {
        "services": "mobibridge",
        "telemetry": unmigrated,
        "xapp_actions": unmigrated,
    }
    assert client.get("/fetchServiceStatus").status_code == 200
