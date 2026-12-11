"""Dashboard data from MobiBridge, in the JSON shapes the frontend already reads.

The frontend types (src/api/types.ts) were written against the old sdl_apis.py
output: string values, dicts keyed by ID, and service rows as
"pod;ready;status;restarts;age". These functions keep that contract so the UI
does not change while the data comes from MobiBridge.
"""

from __future__ import annotations

import threading
import time
from typing import Any

from mobibridge import ApprovalRequired, Bridge
from mobibridge.models import ActionResult, Event, Network, ServiceStatus, UEFlow, XAppState

# ------------------------------------------------------------------ network


def flow_json(flow: UEFlow) -> dict[str, Any]:
    return {
        "msg_id": flow.msg_id,
        "abnormal": {"value": False, "source": "None"},
        "rrc_msg": flow.rrc_msg,
        "nas_msg": flow.nas_msg,
        "rrc_state": str(flow.rrc_state),
        "nas_state": str(flow.nas_state),
        "rrc_sec_state": str(flow.rrc_sec_state),
        "reserved_field_1": str(flow.reserved_field_1),
        "reserved_field_2": str(flow.reserved_field_2),
        "reserved_field_3": str(flow.reserved_field_3),
        "timestamp": str(flow.timestamp),
    }


def network_json(network: Network) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for cell in network.cells.values():
        ues: dict[str, Any] = {}
        for ue in cell.ues.values():
            ue_json: dict[str, Any] = {
                "gnb_cu_ue_f1ap_id": str(ue.gnb_cu_ue_f1ap_id),
                "rnti": str(ue.rnti),
                "s_tmsi": str(ue.s_tmsi),
                "mobile_id": ue.mobile_id,
                "rrc_cipher_alg": str(ue.rrc_cipher_alg),
                "rrc_integrity_alg": str(ue.rrc_integrity_alg),
                "nas_cipher_alg": str(ue.nas_cipher_alg),
                "nas_integrity_alg": str(ue.nas_integrity_alg),
                "timestamp": str(ue.first_seen),
                "mobiflow": [flow_json(f) for f in ue.flows],
                "event": {},
            }
            if len(ue.flows) > 1:
                ue_json["Timestamp"] = str(ue.last_seen)  # the old API's "last updated"
            ues[str(ue.ue_id)] = ue_json
        out[str(cell.nr_cell_id)] = {
            "mcc": cell.mcc,
            "mnc": cell.mnc,
            "tac": cell.tac,
            "report_period": str(cell.report_period),
            "status": str(cell.status),
            "timestamp": str(cell.timestamp),
            "ue": ues,
        }
    return out


# ------------------------------------------------------------------- events


def events_json(events: list[Event]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for i, e in enumerate(events, start=1):
        item: dict[str, Any] = {
            "id": i,
            "source": e.source,
            "name": e.name,
            "cellID": str(e.cell_id),
            "ueID": str(e.ue_id),
            "timestamp": str(e.timestamp),
            "severity": e.severity,
            "description": e.description,
            "active": e.active,
        }
        if e.mobiflow_index is not None:
            item["mobiflow_index"] = e.mobiflow_index
        out[str(i)] = item
    return out


# ----------------------------------------------------------------- services

STATE_TEXT = {
    XAppState.RUNNING: "Running",
    XAppState.PENDING: "ContainerCreating",
    XAppState.FAILED: "Failed",
    XAppState.UNKNOWN: "Unknown",
}


def services_json(services: list[ServiceStatus]) -> dict[str, str]:
    """Display name -> "pod;ready;status;restarts;age", or "" when not deployed."""
    out: dict[str, str] = {}
    for s in services:
        if s.state is XAppState.NOT_DEPLOYED:
            out[s.name] = ""
            continue
        restarts = "" if s.restarts is None else str(s.restarts)
        status = s.reason or STATE_TEXT[s.state]  # e.g. "CrashLoopBackOff", as kubectl shows
        fields = [s.pod or "", s.ready or "", status, restarts, s.age or ""]
        out[s.name] = ";".join(fields)
    return out


# -------------------------------------------------------------- time series


class TimeSeries:
    """Counts sampled whenever the dashboard polls (as the old API did): last 90 samples."""

    def __init__(self, max_points: int = 90):
        self.max_points = max_points
        self._series: dict[str, dict[int, int]] = {
            k: {} for k in ("active_bs", "active_ue", "critical_event", "total_event")
        }
        self._lock = threading.Lock()

    def _add(self, key: str, value: int) -> None:
        series = self._series[key]
        series[int(time.time())] = value
        while len(series) > self.max_points:
            series.pop(min(series))

    def record_network(self, network: Network) -> None:
        connected = [c for c in network.cells.values() if c.connected]
        with self._lock:
            self._add("active_bs", len(connected))
            self._add("active_ue", sum(len(c.ues) for c in connected))

    def record_events(self, events: list[Event]) -> None:
        active = [e for e in events if e.active]
        with self._lock:
            self._add("critical_event", sum(e.severity == "Critical" for e in active))
            self._add("total_event", len(active))

    def snapshot(self) -> dict[str, dict[int, int]]:
        with self._lock:
            return {k: dict(v) for k, v in self._series.items()}


# -------------------------------------------------------------------- xApps

DASHBOARD = "dashboard"
DASHBOARD_USER = "dashboard-user"


def run_user_action(bridge: Bridge, operation: str, args: dict[str, Any]) -> ActionResult:
    """Run an operation a person started by clicking a button in the dashboard.

    The click is the approval: the request is raised as the dashboard and
    approved as the person, so the run is locked and audited like any other.
    """
    try:
        return bridge.run(operation, args, actor=DASHBOARD)
    except ApprovalRequired as pending:
        request_id = pending.request.id
        bridge.approvals.approve(request_id, DASHBOARD_USER)
        return bridge.run(operation, args, actor=DASHBOARD, approval_id=request_id)


def action_json(result: ActionResult) -> tuple[dict[str, Any], int]:
    if result.ok:
        return {"message": result.message, "logs": result.logs}, 200
    return {"error": result.message, "logs": result.logs}, 500
