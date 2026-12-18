"""Synthetic seed data. Fictional procedures, alerts and incidents for demonstration only."""
from copy import deepcopy

_ARTICLES = [
    {"id": "KB-ATS-001", "title": "ATS authentication troubleshooting", "category": "Trading Systems", "system": "Automated Trading System (ATS)",
     "classification": "Restricted", "status": "Published", "version": "2.1", "author_id": "u-bo", "owner": "Trading Systems Support",
     "tags": ["ats", "login", "authentication", "lockout"],
     "procedure": ["Confirm the user and participant code.", "Check the account lock status in the identity console.", "Review recent failed sign-ins for the account.", "Verify the ATS gateway service health page."],
     "escalation": "Escalate to Trading Systems Support if more than one participant is affected."},
    {"id": "KB-NET-004", "title": "VPN connectivity troubleshooting", "category": "Network Operations", "system": "Remote Access VPN",
     "classification": "Internal", "status": "Published", "version": "1.4", "author_id": "u-bo", "owner": "Network Operations",
     "tags": ["vpn", "remote", "disconnect", "connectivity"],
     "procedure": ["Confirm the user's internet connection.", "Check the VPN client version.", "Review the certificate expiry date.", "Reconnect and collect the client log."],
     "escalation": "Escalate to Network Operations if several users are affected."},
    {"id": "KB-SOC-003", "title": "Repeated authentication failure alert response", "category": "Cybersecurity", "system": "Identity & Access",
     "classification": "SOC Restricted", "status": "Published", "version": "1.2", "author_id": "u-fn", "owner": "Security Operations",
     "tags": ["authentication", "failure", "alert", "brute", "lockout"],
     "procedure": ["Confirm the account and source address.", "Compare with known maintenance or change windows.", "Check for a successful sign-in after the failures.", "Record findings and decide whether to escalate."],
     "escalation": "Escalate to the SOC lead for privileged accounts."},
    {"id": "KB-ITSM-001", "title": "Incident escalation procedure", "category": "IT Support", "system": "IT Service Management",
     "classification": "Internal", "status": "Published", "version": "3.0", "author_id": "u-aw", "owner": "IT Service Desk",
     "tags": ["incident", "escalation", "priority", "sla"],
     "procedure": ["Classify the incident priority.", "Notify the owning team.", "Update the ticket with actions taken.", "Inform the service desk lead for P1 and P2."],
     "escalation": "P1 incidents are escalated to IT management immediately."},
    {"id": "KB-NET-018", "title": "VPN certificate renewal checks", "category": "Network Operations", "system": "Remote Access VPN",
     "classification": "Restricted", "status": "Technical Review", "version": "0.1", "author_id": "u-km", "owner": "Network Operations",
     "tags": ["vpn", "certificate"], "procedure": ["List certificates expiring within 30 days."], "escalation": ""},
]
_ALERTS = [
    {"id": "WAZ-1042", "source": "Wazuh", "rule": "Repeated login attempts against one account", "severity": "High", "asset": "ATS-GW-01", "status": "New", "playbook_id": "KB-SOC-003", "ticket_id": None},
    {"id": "WAZ-1044", "source": "Wazuh", "rule": "Unusual outbound DNS volume", "severity": "Medium", "asset": "WS-MOP-0077", "status": "New", "playbook_id": None, "ticket_id": None},
]
_INCIDENTS = [
    {"id": "INC-10421", "title": "Trading participant unable to sign in to ATS", "priority": "P2", "status": "Escalated", "service": "ATS", "related_article_ids": ["KB-ATS-001"]},
    {"id": "INC-10420", "title": "VPN disconnects every few minutes", "priority": "P3", "status": "In Progress", "service": "VPN", "related_article_ids": ["KB-NET-004"]},
]


class Store:
    def __init__(self) -> None:
        self.reset()

    def reset(self) -> None:
        self.articles = deepcopy(_ARTICLES)
        self.alerts = deepcopy(_ALERTS)
        self.incidents = deepcopy(_INCIDENTS)
        self.audit: list[dict] = []

    def log(self, role: str, action: str, target: str, outcome: str = "Success") -> None:
        self.audit.insert(0, {"id": f"AUD-{len(self.audit) + 1:04d}", "role": role, "action": action, "target": target, "outcome": outcome})


store = Store()
