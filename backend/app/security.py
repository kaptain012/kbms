"""Demo role-based access control. Production replaces the X-Demo-Role header with
a validated Microsoft Entra ID bearer token and group claims."""
from fastapi import Header, HTTPException

PERMISSIONS: dict[str, set[str]] = {
    "IT Support Associate": {"knowledge.read", "article.create", "assistant.use", "incident.view", "incident.manage"},
    "Systems Administrator": {"knowledge.read", "article.create", "review.technical", "assistant.use", "incident.view", "incident.manage"},
    "SOC Analyst": {"knowledge.read", "article.create", "review.security", "assistant.use", "soc.view", "soc.investigate", "ticket.draft", "incident.view", "incident.manage"},
    "Knowledge Contributor": {"knowledge.read", "article.create", "assistant.use"},
    "Knowledge Reviewer": {"knowledge.read", "article.create", "review.technical", "assistant.use", "incident.view"},
    "Knowledge Manager": {"knowledge.read", "article.create", "review.technical", "review.owner", "article.publish", "assistant.use", "incident.view", "admin.view"},
    "Read-only Auditor": {"knowledge.read", "incident.view", "soc.view", "admin.view", "audit.view"},
}
PERMISSIONS["System Administrator"] = set().union(*PERMISSIONS.values()) | {"admin.manage"}

CLEARANCE: dict[str, set[str]] = {
    "IT Support Associate": {"Internal", "Restricted"},
    "Systems Administrator": {"Internal", "Restricted"},
    "SOC Analyst": {"Internal", "Restricted", "SOC Restricted"},
    "Knowledge Contributor": {"Internal"},
    "Knowledge Reviewer": {"Internal", "Restricted"},
    "Knowledge Manager": {"Internal", "Restricted", "SOC Restricted"},
    "System Administrator": {"Internal", "Restricted", "SOC Restricted"},
    "Read-only Auditor": {"Internal", "Restricted"},
}


def current_role(x_demo_role: str | None = Header(default=None)) -> str:
    if x_demo_role not in PERMISSIONS:
        raise HTTPException(status_code=401, detail="Unknown or missing role")
    return x_demo_role


def require(role: str, permission: str) -> None:
    if permission not in PERMISSIONS[role]:
        raise HTTPException(status_code=403, detail=f"The {role} role is not authorised for {permission}")


def is_approved_for(role: str, article: dict) -> bool:
    return (
        article["status"] == "Published"
        and "knowledge.read" in PERMISSIONS[role]
        and article["classification"] in CLEARANCE[role]
    )
