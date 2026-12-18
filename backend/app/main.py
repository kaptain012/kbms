"""NSE KBMS demo API. Synthetic data, in-memory state, no production connections."""
import os
from typing import Literal

from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import rag
from .data import store
from .security import PERMISSIONS, current_role, is_approved_for, require

app = FastAPI(title="NSE KBMS demo API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:8080").split(","),
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "X-Demo-Role"],
)

STAGE_PERMISSION = {"Technical Review": "review.technical", "Security Review": "review.security", "Owner Approval": "review.owner"}
DEMO_USER_ID = "u-km"


class ArticleIn(BaseModel):
    title: str = Field(min_length=5, max_length=160)
    category: str = Field(min_length=2, max_length=60)
    system: str = Field(min_length=2, max_length=80)
    classification: Literal["Internal", "Restricted", "SOC Restricted"] = "Internal"
    procedure: list[str] = Field(min_length=1, max_length=30)
    escalation: str = Field(default="", max_length=600)
    tags: list[str] = Field(default_factory=list, max_length=12)


class ReviewIn(BaseModel):
    decision: Literal["approve", "changes", "reject"]
    comment: str = Field(default="", max_length=600)


class AskIn(BaseModel):
    question: str = Field(min_length=2, max_length=300)


class TicketDraftIn(BaseModel):
    alert_id: str = Field(max_length=20)
    approved_by_analyst: bool = False


def _article(article_id: str) -> dict:
    found = next((a for a in store.articles if a["id"] == article_id), None)
    if not found:
        raise HTTPException(status_code=404, detail="Article not found")
    return found


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "simulated": True}


@app.get("/api/articles")
def list_articles(role: str = Depends(current_role)) -> list[dict]:
    require(role, "knowledge.read")
    return [a for a in store.articles if is_approved_for(role, a)]


@app.post("/api/articles", status_code=201)
def create_article(body: ArticleIn, role: str = Depends(current_role)) -> dict:
    require(role, "article.create")
    article = {**body.model_dump(), "id": f"KB-NEW-{len(store.articles) + 1:03d}", "status": "Draft", "version": "0.1",
               "author_id": DEMO_USER_ID, "owner": "Unassigned"}
    store.articles.append(article)
    store.log(role, "Created draft", article["id"])
    return article


@app.post("/api/articles/{article_id}/review")
def review_article(article_id: str, body: ReviewIn, role: str = Depends(current_role)) -> dict:
    article = _article(article_id)
    permission = STAGE_PERMISSION.get(article["status"])
    if not permission:
        raise HTTPException(status_code=409, detail="This article is not awaiting review")
    if permission not in PERMISSIONS[role]:
        store.log(role, "Review blocked", article_id, "Denied")
        raise HTTPException(status_code=403, detail=f"The {role} role cannot perform {article['status'].lower()}")
    if article["author_id"] == DEMO_USER_ID and article["classification"] != "Internal":
        store.log(role, "Review blocked (segregation of duties)", article_id, "Denied")
        raise HTTPException(status_code=403, detail="Segregation of duties: another reviewer must approve this restricted article")
    if body.decision != "approve" and len(body.comment.strip()) < 5:
        raise HTTPException(status_code=422, detail="Add a comment explaining what needs to change")
    if body.decision == "approve":
        if article["status"] == "Technical Review":
            article["status"] = "Owner Approval" if article["classification"] == "Internal" else "Security Review"
        elif article["status"] == "Security Review":
            article["status"] = "Owner Approval"
        else:
            article["status"] = "Approved"
    else:
        article["status"] = "Changes Requested" if body.decision == "changes" else "Rejected"
    store.log(role, f"Review decision: {body.decision}", article_id)
    return article


@app.post("/api/assistant/ask")
def ask(body: AskIn, role: str = Depends(current_role)) -> dict:
    require(role, "assistant.use")
    result = rag.answer(body.question, store.articles, role)
    store.log(role, f"AI assistant query ({result['kind']})", ", ".join(s["id"] for s in result["sources"]) or "No source")
    return result


@app.get("/api/alerts")
def list_alerts(role: str = Depends(current_role)) -> list[dict]:
    require(role, "soc.view")
    return store.alerts


@app.get("/api/incidents")
def list_incidents(role: str = Depends(current_role)) -> list[dict]:
    require(role, "incident.view")
    return store.incidents


@app.post("/api/incidents/draft", status_code=201)
def draft_ticket(body: TicketDraftIn, role: str = Depends(current_role)) -> dict:
    require(role, "ticket.draft")
    alert = next((a for a in store.alerts if a["id"] == body.alert_id), None)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    if alert["ticket_id"]:
        raise HTTPException(status_code=409, detail=f"Ticket {alert['ticket_id']} already exists for this alert")
    draft = {"title": f"[{alert['source']}] {alert['rule']} on {alert['asset']}",
             "priority": {"Critical": "P1", "High": "P2", "Medium": "P3"}.get(alert["severity"], "P4"),
             "related_article_ids": [alert["playbook_id"]] if alert["playbook_id"] else []}
    if not body.approved_by_analyst:
        return {"created": False, "draft": draft}
    number = max(int(i["id"].removeprefix("INC-")) for i in store.incidents) + 1
    incident = {**draft, "id": f"INC-{number}", "status": "New", "service": "Endpoint"}
    store.incidents.insert(0, incident)
    alert["ticket_id"], alert["status"] = incident["id"], "Escalated"
    store.log(role, "Approved ITSM ticket draft (simulated create)", incident["id"])
    return {"created": True, "incident": incident}


@app.get("/api/audit")
def audit(role: str = Depends(current_role)) -> list[dict]:
    require(role, "audit.view")
    return store.audit
