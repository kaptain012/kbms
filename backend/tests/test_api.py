import pytest
from fastapi.testclient import TestClient

from app.data import store
from app.main import app

client = TestClient(app)


def role(name: str) -> dict:
    return {"X-Demo-Role": name}


@pytest.fixture(autouse=True)
def fresh():
    store.reset()


def test_missing_role_is_rejected():
    assert client.get("/api/articles").status_code == 401


def test_library_hides_restricted_and_unpublished():
    ids = [a["id"] for a in client.get("/api/articles", headers=role("Knowledge Contributor")).json()]
    assert "KB-NET-004" in ids
    assert "KB-SOC-003" not in ids and "KB-ATS-001" not in ids and "KB-NET-018" not in ids


def test_assistant_cites_refuses_and_admits_no_match():
    ask = lambda q, r: client.post("/api/assistant/ask", json={"question": q}, headers=role(r)).json()
    assert ask("How do I troubleshoot ATS login failures?", "Systems Administrator")["sources"][0]["id"] == "KB-ATS-001"
    assert ask("Restart the ATS gateway", "System Administrator")["kind"] == "refused"
    assert ask("How do I configure the canteen coffee machine?", "System Administrator")["kind"] == "no_match"
    hidden = ask("How do I respond to repeated authentication failure alerts?", "Knowledge Contributor")
    assert "KB-SOC-003" not in [s["id"] for s in hidden["sources"]] and hidden["restricted_hidden"] is True


def test_author_cannot_approve_own_restricted_article():
    res = client.post("/api/articles/KB-NET-018/review", json={"decision": "approve"}, headers=role("System Administrator"))
    assert res.status_code == 403


def test_ticket_needs_analyst_approval_and_permission():
    body = {"alert_id": "WAZ-1042"}
    assert client.post("/api/incidents/draft", json=body, headers=role("Read-only Auditor")).status_code == 403
    assert client.post("/api/incidents/draft", json=body, headers=role("SOC Analyst")).json()["created"] is False
    created = client.post("/api/incidents/draft", json={**body, "approved_by_analyst": True}, headers=role("SOC Analyst"))
    assert created.json()["created"] is True
    assert client.post("/api/incidents/draft", json={**body, "approved_by_analyst": True}, headers=role("SOC Analyst")).status_code == 409


def test_audit_log_is_restricted():
    assert client.get("/api/audit", headers=role("IT Support Associate")).status_code == 403
    assert client.get("/api/audit", headers=role("Read-only Auditor")).status_code == 200
