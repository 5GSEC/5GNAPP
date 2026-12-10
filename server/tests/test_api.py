"""Endpoint tests. The cluster is not needed: SIMULATION_MODE serves sample data."""

import pytest

import server

# ------------------------------------------------------------------ network


@pytest.mark.parametrize(
    "path", ["/fetchServiceStatus", "/fetchSdlData", "/fetchSdlEventData", "/fetchTimeSeriesData"]
)
def test_network_endpoints_serve_sample_data(client, path):
    res = client.get(path)
    assert res.status_code == 200
    assert isinstance(res.get_json(), dict)


def test_service_status_uses_display_names(client):
    assert "MobieXpert xApp" in client.get("/fetchServiceStatus").get_json()


def test_network_snapshot_has_cells_with_ues(client):
    network = client.get("/fetchSdlData").get_json()
    assert network
    cell = next(iter(network.values()))
    assert {"mcc", "mnc", "status", "ue"} <= cell.keys()


# -------------------------------------------------------------------- xApps


@pytest.mark.parametrize("path", ["/buildXapp", "/deployXapp", "/unDeployXapp"])
@pytest.mark.parametrize("body", [None, {}, {"xapp_name": ""}, {"xapp_name": 3}])
def test_xapp_actions_require_a_name(client, path, body):
    res = client.post(path, json=body) if body is not None else client.post(path)
    assert res.status_code == 400
    assert res.get_json()["error"] == "xapp_name is required in the request body"


@pytest.mark.parametrize(
    "path,message",
    [
        ("/deployXapp", "MobieXpert xApp is deployed successfully"),
        ("/unDeployXapp", "MobieXpert xApp is undeployed successfully"),
    ],
)
def test_xapp_actions(client, path, message):
    res = client.post(path, json={"xapp_name": "MobieXpert xApp"})
    assert res.status_code == 200
    assert res.get_json()["message"] == message


# --------------------------------------------------------- MobieXpert rules


def rules_file(root):
    return root / "MobieXpert" / "src" / "pbest" / "expert" / "rules.pbest"


def test_rules_missing_gives_a_hint(client, xapp_root):
    url = "/api/mobieexpert/rules"
    for res in (client.get(url), client.put(url, data="x")):
        assert res.status_code == 404
        assert res.get_json()["hint"] == "Have you built MobieXpert?"
    assert not rules_file(xapp_root).exists()


def test_rules_read_and_write(client, xapp_root):
    path = rules_file(xapp_root)
    path.parent.mkdir(parents=True)
    path.write_text("rule A\n", encoding="utf-8")

    res = client.get("/api/mobieexpert/rules")
    assert res.status_code == 200
    assert res.mimetype == "text/plain"
    assert res.get_data(as_text=True) == "rule A\n"

    res = client.put("/api/mobieexpert/rules", data="rule A\nrule B\n")
    assert res.status_code == 204
    assert path.read_text(encoding="utf-8") == "rule A\nrule B\n"


# ---------------------------------------------------------------- LLM config


def test_llm_config_without_key(client):
    res = client.get("/llm/config")
    assert res.get_json() == {
        "api_key_set": False,
        "api_key_hint": None,
        "model": "gemini-2.5-flash",
    }
    assert client.get("/llm/models").status_code == 400


def test_save_requires_a_key(client, fake_agent):
    res = client.post("/llm/config", json={"api_key": "  ", "model": ""})
    assert res.status_code == 400
    assert fake_agent.built == []


def test_save_builds_the_agent_and_never_returns_the_key(client, fake_agent):
    res = client.post(
        "/llm/config", json={"api_key": "secret-key-1234", "model": "models/gemini-2.5-pro"}
    )
    assert res.status_code == 200

    settings = fake_agent.built[-1]
    assert settings.google_api_key == "secret-key-1234"
    assert settings.gemini_model == "gemini-2.5-pro"
    assert settings.local_model is None
    assert isinstance(server.mobillm_agent, fake_agent)

    body = client.get("/llm/config").get_data(as_text=True)
    assert "secret-key-1234" not in body
    assert client.get("/llm/config").get_json() == {
        "api_key_set": True,
        "api_key_hint": "…1234",
        "model": "models/gemini-2.5-pro",
    }


def test_blank_key_keeps_the_saved_one(client, fake_agent):
    client.post("/llm/config", json={"api_key": "secret-key-1234", "model": ""})
    res = client.post("/llm/config", json={"model": "models/gemini-2.5-flash"})
    assert res.status_code == 200
    assert fake_agent.built[-1].google_api_key == "secret-key-1234"
    assert server.llm_config == {"api_key": "secret-key-1234", "model": "models/gemini-2.5-flash"}


def test_failed_save_keeps_the_previous_config(client, fake_agent):
    client.post("/llm/config", json={"api_key": "secret-key-1234", "model": ""})
    working_agent = server.mobillm_agent
    fake_agent.fail_with = RuntimeError("bad model")

    res = client.post("/llm/config", json={"api_key": "other-key-9999", "model": "x"})
    assert res.status_code == 400
    assert "bad model" in res.get_json()["error"]
    assert server.llm_config["api_key"] == "secret-key-1234"
    assert server.mobillm_agent is working_agent


def test_startup_without_key_leaves_agent_unset(fake_agent):
    server.init_agent_from_env()
    assert server.mobillm_agent is None
    assert fake_agent.built == []


def test_startup_uses_the_environment_key(monkeypatch, fake_agent):
    monkeypatch.setitem(server.llm_config, "api_key", "env-key-abcd")
    server.init_agent_from_env()
    assert fake_agent.built[-1].google_api_key == "env-key-abcd"
    assert fake_agent.built[-1].gemini_model == "gemini-2.5-flash"


def test_startup_survives_a_failing_agent(monkeypatch, fake_agent):
    monkeypatch.setitem(server.llm_config, "api_key", "env-key-abcd")
    fake_agent.fail_with = RuntimeError("no network")
    server.init_agent_from_env()
    assert server.mobillm_agent is None


# ------------------------------------------------------------------ MobiLLM


@pytest.mark.parametrize("path", ["/mobillm/chat", "/mobillm/security_analysis"])
def test_agent_endpoints_before_setup(client, path):
    assert client.post(path, json={"message": " "}).status_code == 400
    res = client.post(path, json={"message": "hi"})
    assert res.status_code == 200
    assert res.get_json()["output"] == server.NOT_INITIALIZED


def test_chat(client, fake_agent):
    server.mobillm_agent = fake_agent(server.Settings())
    res = client.post("/mobillm/chat", json={"message": " How many UEs? "})
    assert res.get_json() == {"output": "echo: How many UEs?", "thread_id": "t1"}


def test_chat_error(client, fake_agent, monkeypatch):
    server.mobillm_agent = fake_agent(server.Settings())

    def boom(query):
        raise RuntimeError("quota exceeded")

    monkeypatch.setattr(server.mobillm_agent, "chat", boom)
    res = client.post("/mobillm/chat", json={"message": "hi"})
    assert res.status_code == 500
    assert res.get_json() == {"error": "quota exceeded"}


def test_resume_reports_the_interrupt(client, fake_agent):
    agent = server.mobillm_agent = fake_agent(server.Settings())
    assert client.post("/mobillm/sendLLMResumeCommand", json={}).status_code == 400

    res = client.post(
        "/mobillm/sendLLMResumeCommand",
        json={"type": "approve", "config_data": "a=2", "thread_id": "t9"},
    )
    assert res.status_code == 200
    body = res.get_json()
    assert agent.resumed == ({"type": "approve", "config_data": "a=2"}, "t9")
    assert body["interrupted"] is True
    assert body["interrupt_prompt"] == "Approve this change?"
    assert (body["original_config"], body["updated_config"]) == ("a=1", "a=2")


# --------------------------------------------------------------- compliance


def test_compliance(client):
    rows = client.get("/getComplianceData").get_json()["data"]
    assert len(rows) > 1
    assert rows[0][0]


# --------------------------------------------------------------------- CORS


@pytest.mark.parametrize("origin", ["http://localhost:3000", "http://127.0.0.1:4173"])
def test_cors_allows_local_ui(client, origin):
    res = client.get("/fetchServiceStatus", headers={"Origin": origin})
    assert res.headers.get("Access-Control-Allow-Origin") == origin


def test_cors_blocks_other_sites(client):
    res = client.get("/fetchServiceStatus", headers={"Origin": "https://evil.example"})
    assert "Access-Control-Allow-Origin" not in res.headers
