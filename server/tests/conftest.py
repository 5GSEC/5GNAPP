"""Test setup: run the API in simulation mode with no LLM key and no shell commands."""

import os
import sys
import tempfile
from dataclasses import dataclass

import pytest

# Must be set before server / MobiLLM are imported (they read these at import).
os.environ["SIMULATION_MODE"] = "true"
os.environ["XAPP_ROOT_PATH"] = tempfile.mkdtemp(prefix="xapp-root-")
os.environ["LANGSMITH_TRACING"] = "false"
for var in ("GOOGLE_API_KEY", "MOBILLM_GOOGLE_API_KEY", "CORS_ORIGINS"):
    os.environ.pop(var, None)

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from mobibridge import Bridge, BridgeConfig  # noqa: E402

import napp_bridge  # noqa: E402
import server  # noqa: E402
from MobiLLM.tools import sdl_apis  # noqa: E402


@pytest.fixture(autouse=True)
def no_shell(monkeypatch):
    """Some SDL reads still run kubectl in simulation mode; never let tests shell out."""
    calls: list[str] = []

    def fake_execute(command):
        calls.append(command)
        return ""

    monkeypatch.setattr(sdl_apis, "execute_command", fake_execute)
    return calls


@pytest.fixture(autouse=True)
def bridge(tmp_path, monkeypatch):
    """A fresh simulated MobiBridge per test (xApp state and time series are in memory)."""
    fresh = Bridge.from_config(BridgeConfig(audit_log=tmp_path / "audit.jsonl"))
    monkeypatch.setattr(server, "bridge", fresh)
    monkeypatch.setattr(server, "time_series", napp_bridge.TimeSeries())
    return fresh


@pytest.fixture(autouse=True)
def fresh_llm_state(monkeypatch):
    monkeypatch.setattr(server, "llm_config", {"api_key": None, "model": "gemini-2.5-flash"})
    monkeypatch.setattr(server, "mobillm_agent", None)


@pytest.fixture
def client():
    return server.app.test_client()


@pytest.fixture
def xapp_root(tmp_path, monkeypatch):
    monkeypatch.setenv("XAPP_ROOT_PATH", str(tmp_path))
    return tmp_path


@dataclass
class FakeInterrupt:
    """Stands in for langgraph's Interrupt (also a dataclass)."""

    value: str


class FakeAgent:
    """Records how it was built; replies with canned answers."""

    built: list = []
    fail_with: Exception | None = None

    def __init__(self, settings):
        if FakeAgent.fail_with:
            raise FakeAgent.fail_with
        self.settings = settings
        FakeAgent.built.append(settings)

    def chat(self, query):
        return {"output": f"echo: {query}", "thread_id": "t1"}

    def security_analysis(self, query):
        return {"output": "analysis", "thread_id": "t2"}

    def resume(self, command, thread_id):
        self.resumed = (command, thread_id)
        return {
            "thread_id": thread_id,
            "__interrupt__": [FakeInterrupt("Approve this change?```diff```")],
            "original_config": "a=1",
            "updated_config": "a=2",
        }


@pytest.fixture
def fake_agent(monkeypatch):
    FakeAgent.built = []
    FakeAgent.fail_with = None
    monkeypatch.setattr(server, "MobiLLMService", FakeAgent)
    return FakeAgent
