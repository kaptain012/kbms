import { offset } from "@/lib/format";
import type { Article, ArticleStatus, Classification } from "@/types";

/** Synthetic knowledge articles. Fictional procedures written for demonstration only. */
interface Seed {
  id: string;
  title: string;
  description: string;
  category: string;
  system: string;
  cls?: Classification;
  authorId?: string;
  author?: string;
  owner: string;
  version?: string;
  updated: number;
  due: number;
  status?: ArticleStatus;
  symptoms: string;
  steps: string[];
  escalation: string;
  tags: string[];
  related?: string[];
  views?: number;
  helpful?: number;
}

function mk(s: Seed): Article {
  const status = s.status ?? "Published";
  const author = s.author ?? "Brian Otieno";
  const version = s.version ?? "1.0";
  return {
    id: s.id,
    title: s.title,
    description: s.description,
    category: s.category,
    affectedSystem: s.system,
    classification: s.cls ?? "Internal",
    authorId: s.authorId ?? "u-bo",
    author,
    owner: s.owner,
    version,
    lastUpdated: offset(s.updated),
    reviewDue: offset(s.due),
    status,
    symptoms: s.symptoms,
    procedure: s.steps,
    escalation: s.escalation,
    tags: s.tags,
    attachments:
      status === "Published"
        ? [{ name: `${s.id}-checklist.pdf`, size: "184 KB" }, { name: `${s.id}-evidence-template.docx`, size: "42 KB" }]
        : [],
    versions: [
      { version, date: offset(s.updated), author, summary: status === "Published" ? "Reviewed and re-approved" : "Working draft" },
      ...(version !== "1.0"
        ? [{ version: "1.0", date: offset(s.updated - 120), author, summary: "Initial approved version" }]
        : []),
    ],
    history: [
      { id: `${s.id}-h1`, at: offset(s.updated - 3), actor: author, actorRole: "Author", action: "Submitted for review", toStatus: "Technical Review" as ArticleStatus, comment: "" },
      ...(status === "Published" || status === "Approved" || status === "Archived"
        ? [
            { id: `${s.id}-h2`, at: offset(s.updated - 2), actor: "David Kiprono", actorRole: "Knowledge Reviewer", action: "Technical review approved", toStatus: "Owner Approval" as ArticleStatus, comment: "Steps verified against the test environment." },
            { id: `${s.id}-h3`, at: offset(s.updated - 1), actor: "Amina Wanjiru", actorRole: "Knowledge Manager", action: "Owner approval granted", toStatus: "Approved" as ArticleStatus, comment: "" },
          ]
        : []),
      ...(status === "Published"
        ? [{ id: `${s.id}-h4`, at: offset(s.updated), actor: "Amina Wanjiru", actorRole: "Knowledge Manager", action: "Published", toStatus: "Published" as ArticleStatus, comment: "" }]
        : []),
    ],
    relatedIds: s.related ?? [],
    helpful: s.helpful ?? 12,
    notHelpful: 1,
    views: s.views ?? 80,
  };
}

export const seedArticles: Article[] = [
  mk({
    id: "KB-ATS-001", title: "ATS authentication troubleshooting", category: "Trading Systems", system: "Automated Trading System (ATS)", cls: "Restricted", owner: "Trading Systems Support", version: "1.2", updated: -21, due: 12, views: 412, helpful: 58,
    description: "Approved diagnostic sequence for users who cannot sign in to the ATS front end or experience repeated login failures.",
    symptoms: "User cannot authenticate to the ATS; repeated login failures; session rejected after password entry.",
    steps: [
      "Confirm an incident ticket exists and record the affected user, workstation and time of failure.",
      "Check the ATS service health page and confirm the authentication gateway is reporting healthy.",
      "Verify the user's account status and group membership in the identity directory (read-only check).",
      "Review authorised authentication logs for the user over the last 30 minutes and note the failure reason code.",
      "If the failure is a credential or lockout issue, follow the approved password reset procedure (KB-IT-011).",
      "If several users are affected or logs show unusual source addresses, stop and escalate to the SOC.",
    ],
    escalation: "Escalate to Trading Systems Support (P2) if more than one trading participant is affected. Escalate suspicious activity to the SOC using KB-SOC-003.",
    tags: ["ats", "login", "authentication", "failure", "trading", "sign-in", "lockout"], related: ["KB-IT-011", "KB-ITSM-001", "KB-SOC-003"],
  }),
  mk({
    id: "KB-NET-004", title: "VPN connectivity troubleshooting", category: "Network Operations", system: "Remote Access VPN", owner: "Network Operations", version: "1.1", updated: -34, due: 56, views: 365, helpful: 49,
    description: "Checklist for remote staff who cannot establish or keep a VPN connection.",
    symptoms: "VPN client fails to connect, disconnects repeatedly, or connects but internal systems are unreachable.",
    steps: [
      "Confirm the user has a working internet connection and can reach a public website.",
      "Check that the VPN client version matches the approved version listed on the IT portal.",
      "Ask the user to complete MFA again and note any error code shown by the client.",
      "Verify the user's account is in the remote-access group and not expired.",
      "Check the VPN concentrator status dashboard for capacity or certificate warnings.",
      "Collect the client log bundle and attach it to the incident before escalating.",
    ],
    escalation: "Escalate to Network Operations if the concentrator shows warnings or more than five users report failures within 15 minutes.",
    tags: ["vpn", "connectivity", "remote", "network", "mfa", "tunnel"], related: ["KB-IT-011", "KB-NET-002"],
  }),
  mk({
    id: "KB-SOC-003", title: "Repeated authentication failure alert response", category: "Cybersecurity", system: "Identity & Access", cls: "SOC Restricted", author: "Faith Njeri", authorId: "u-fn", owner: "Security Operations Centre", version: "2.0", updated: -14, due: 76, views: 198, helpful: 31,
    description: "SOC playbook for investigating repeated authentication failures raised by Wazuh or Splunk.",
    symptoms: "Alert for multiple failed sign-ins against one account or from one source within a short window.",
    steps: [
      "Open the alert and confirm rule, affected account, source address and failure count.",
      "Review identity logs for the account over the previous 24 hours for successful sign-ins after failures.",
      "Check whether the source address is a known corporate, VPN or participant range.",
      "Correlate with endpoint events for the same asset to rule out a misconfigured service.",
      "Classify as user error, misconfiguration or suspected attack and record the evidence.",
      "If an attack is suspected, raise a security incident for human approval. Do not lock accounts from this tool.",
    ],
    escalation: "Escalate to the SOC Lead immediately if a successful sign-in follows the failures or a privileged account is involved.",
    tags: ["authentication", "failure", "repeated", "login", "brute", "soc", "playbook", "investigate", "alert"], related: ["KB-ATS-001", "KB-ITSM-001", "KB-SOC-007"],
  }),
  mk({
    id: "KB-NET-002", title: "Network switch unavailable: first response", category: "Network Operations", system: "Core & Access Switching", cls: "Restricted", owner: "Network Operations", version: "1.3", updated: -40, due: 5, views: 233, helpful: 36,
    description: "First-response steps when monitoring reports a network switch as unavailable.",
    symptoms: "Monitoring shows a switch down; users on one floor or segment lose connectivity.",
    steps: [
      "Confirm the alert in the monitoring console and identify the switch, location and affected segments.",
      "Check whether redundant paths are carrying traffic and whether trading connectivity is affected.",
      "Verify power and environmental status for the rack through the facilities dashboard.",
      "Attempt out-of-band reachability checks only; do not reload the device without change approval.",
      "Record affected services and notify the service desk so user-facing communication can start.",
      "Open a P2 incident (P1 if trading connectivity is affected) and assign it to Network Operations.",
    ],
    escalation: "Escalate to the Network Operations on-call engineer. Any restart or configuration change requires an approved emergency change.",
    tags: ["network", "switch", "unavailable", "outage", "connectivity", "down"], related: ["KB-ITSM-001", "KB-NET-004"],
  }),
  mk({
    id: "KB-ITSM-001", title: "Incident escalation procedure", category: "IT Support", system: "IT Service Management", owner: "IT Service Desk", version: "2.1", updated: -60, due: 30, views: 301, helpful: 44,
    description: "Approved escalation path, priority definitions and communication expectations for IT incidents.",
    symptoms: "An incident cannot be resolved at first line, is close to breaching its SLA, or affects a critical service.",
    steps: [
      "Confirm the incident priority using the impact and urgency matrix (P1 to P4).",
      "Document the diagnostic steps already taken and attach evidence to the ticket.",
      "Escalate functionally to the owning resolver team named on the service record.",
      "For P1 and P2 incidents, notify the IT Duty Manager and start the communication template.",
      "Update the ticket at each agreed interval until resolution.",
      "After resolution, link the knowledge article used or propose a new draft.",
    ],
    escalation: "P1: IT Duty Manager within 15 minutes. P2: resolver team lead within 30 minutes. Security concerns: SOC.",
    tags: ["incident", "escalation", "priority", "sla", "itsm", "escalate"], related: ["KB-ATS-001", "KB-NET-002"],
  }),
  mk({
    id: "KB-IT-011", title: "Password reset and MFA re-enrolment", category: "IT Support", system: "Identity & Access", owner: "IT Service Desk", version: "1.4", updated: -18, due: 102, views: 520, helpful: 71,
    description: "How the service desk verifies identity and resets a password or MFA method.",
    symptoms: "User has forgotten their password, is locked out, or has replaced their phone.",
    steps: [
      "Verify the user's identity using the approved verification questions.",
      "Confirm there is no open security incident on the account.",
      "Issue a temporary password through the identity portal and require change at next sign-in.",
      "For MFA, remove the old method and guide the user through re-enrolment.",
      "Record the verification method used in the ticket.",
    ],
    escalation: "Escalate to the SOC if the user did not request the reset or verification fails.",
    tags: ["password", "reset", "mfa", "lockout", "account", "identity"], related: ["KB-ATS-001", "KB-NET-004"],
  }),
  mk({
    id: "KB-IT-007", title: "Printer queue not responding", category: "IT Support", system: "Print Services", owner: "IT Service Desk", version: "2.1", updated: -75, due: -4, views: 276, helpful: 40,
    description: "Steps to clear a stuck print queue and restore printing for a floor printer.",
    symptoms: "Jobs remain in the queue; printer shows ready but nothing prints.",
    steps: [
      "Confirm which printer and queue are affected and whether other users see the same issue.",
      "Check the printer panel for paper, toner or jam messages.",
      "Ask the user to cancel their own stuck jobs from the queue window.",
      "Check the print server queue status in the management console.",
      "If the queue remains stuck, raise a request for the server team to clear the spooler.",
    ],
    escalation: "Escalate to Infrastructure if the print server spooler needs to be cleared or several queues are affected.",
    tags: ["printer", "print", "queue", "spooler", "printing"], related: ["KB-ITSM-001"],
  }),
  mk({
    id: "KB-SOC-007", title: "Endpoint malware alert triage", category: "Cybersecurity", system: "Endpoint Protection", cls: "SOC Restricted", author: "Faith Njeri", authorId: "u-fn", owner: "Security Operations Centre", version: "1.1", updated: -30, due: 60, views: 144, helpful: 22,
    description: "SOC playbook for triaging endpoint malware detections.",
    symptoms: "Endpoint agent reports a malicious or suspicious file, process or script.",
    steps: [
      "Confirm the detection name, file hash, path and the user signed in to the endpoint.",
      "Check whether the agent quarantined the file and whether the process is still running.",
      "Search for the same hash across other endpoints.",
      "Review recent email and web activity for the user as possible delivery vectors.",
      "Record findings and recommend containment for human approval.",
    ],
    escalation: "Escalate to the SOC Lead if the hash appears on more than one endpoint or on a server.",
    tags: ["endpoint", "malware", "detection", "quarantine", "soc", "playbook", "virus"], related: ["KB-SOC-009", "KB-SOC-003"],
  }),
  mk({
    id: "KB-SOC-009", title: "Endpoint policy deviation review", category: "Cybersecurity", system: "Endpoint Protection", cls: "Restricted", author: "Faith Njeri", authorId: "u-fn", owner: "Security Operations Centre", updated: -45, due: 45, views: 97, helpful: 14,
    description: "How to review endpoints that drift from the approved security baseline.",
    symptoms: "Configuration assessment reports a failed baseline check such as disabled disk encryption or outdated agent.",
    steps: [
      "Identify the failed checks and the endpoint owner.",
      "Confirm whether an approved exception exists for the device.",
      "Ask the service desk to schedule remediation with the user.",
      "Re-run the assessment after remediation and attach the result.",
    ],
    escalation: "Escalate to the SOC if the same deviation recurs after remediation.",
    tags: ["endpoint", "policy", "deviation", "baseline", "compliance", "configuration"], related: ["KB-SOC-007"],
  }),
  mk({
    id: "KB-INF-005", title: "Server low disk space response", category: "Infrastructure", system: "Windows & Linux Servers", cls: "Restricted", owner: "Infrastructure Team", version: "1.1", updated: -52, due: 38, views: 161, helpful: 25,
    description: "Safe steps for responding to low disk space alerts on application servers.",
    symptoms: "Monitoring reports less than 10% free space on a server volume.",
    steps: [
      "Identify the volume, growth rate and the application that owns the data.",
      "Check for known large log or temporary directories listed in the server runbook.",
      "Archive logs using the approved rotation script; never delete application data.",
      "Confirm free space has recovered and the alert has cleared.",
      "Record the root cause and propose a capacity change if growth is sustained.",
    ],
    escalation: "Escalate to the application owner before touching any data directory.",
    tags: ["server", "disk", "space", "storage", "capacity", "infrastructure"], related: ["KB-ITSM-001"],
  }),
  mk({
    id: "KB-MSV-002", title: "Market surveillance data feed delay", category: "Market Surveillance", system: "Surveillance Platform", cls: "Restricted", author: "Grace Mutua", authorId: "u-gm", owner: "Market Operations", updated: -25, due: 65, views: 88, helpful: 13,
    description: "Checks to perform when the surveillance platform reports delayed trade data.",
    symptoms: "Surveillance dashboards show stale data or a feed latency warning.",
    steps: [
      "Confirm the latency value and which feed is affected.",
      "Check the upstream ATS market data publisher status.",
      "Verify the interface service is running using the read-only status page.",
      "Notify Market Operations so manual monitoring can start if the delay exceeds five minutes.",
    ],
    escalation: "Escalate to Trading Systems Support and Market Operations if the delay exceeds five minutes during trading hours.",
    tags: ["surveillance", "feed", "delay", "latency", "market", "data"], related: ["KB-ATS-001"],
  }),
  mk({
    id: "KB-CDS-003", title: "Settlement file transfer failure", category: "Clearing and Depository Systems", system: "Settlement Interface", cls: "Restricted", owner: "Clearing & Settlement IT", updated: -38, due: 22, views: 74, helpful: 11,
    description: "First-line checks when an end-of-day settlement file does not arrive.",
    symptoms: "Scheduled file transfer job reports failure or the receiving party reports a missing file.",
    steps: [
      "Check the transfer job status and error message in the scheduler.",
      "Confirm the source file was generated and its size is as expected.",
      "Verify connectivity to the secure transfer gateway.",
      "Do not resend manually; request a controlled re-run from the application owner.",
    ],
    escalation: "Escalate to Clearing & Settlement IT immediately; settlement deadlines apply.",
    tags: ["settlement", "file", "transfer", "clearing", "depository", "sftp"], related: ["KB-ITSM-001"],
  }),
  mk({
    id: "KB-BCP-001", title: "Business continuity activation checklist (IT)", category: "Business Continuity", system: "All critical services", cls: "Restricted", author: "Amina Wanjiru", authorId: "u-aw", owner: "IT Duty Manager", version: "3.0", updated: -90, due: -10, views: 132, helpful: 19,
    description: "IT responsibilities when the business continuity plan is invoked.",
    symptoms: "A disruption prevents normal operation of the primary site or a critical service.",
    steps: [
      "Confirm the invocation decision with the IT Duty Manager.",
      "Open the continuity bridge and confirm roles.",
      "Verify remote access capacity and critical service status.",
      "Issue the first staff communication using the approved template.",
      "Log all decisions with times for the post-incident review.",
    ],
    escalation: "The IT Duty Manager escalates to executive management according to the continuity plan.",
    tags: ["continuity", "bcp", "activation", "disruption", "business"], related: ["KB-DR-002"],
  }),
  mk({
    id: "KB-DR-002", title: "Disaster recovery failover test runbook", category: "Disaster Recovery", system: "DR Site", cls: "Restricted", owner: "Infrastructure Team", version: "1.2", updated: -110, due: 18, views: 69, helpful: 9,
    description: "Sequence for the scheduled DR failover test, including evidence to capture.",
    symptoms: "Scheduled DR test window.",
    steps: [
      "Confirm the approved change record and test window.",
      "Verify replication status is healthy before starting.",
      "Follow the service-by-service failover order in the test plan.",
      "Capture recovery times and validation screenshots for each service.",
      "Fail back in the documented order and confirm normal operation.",
    ],
    escalation: "Stop the test and escalate to the Infrastructure Lead if replication is unhealthy or validation fails.",
    tags: ["disaster", "recovery", "failover", "dr", "test", "replication"], related: ["KB-BCP-001"],
  }),
  // ---- Articles in the approval workflow ----
  mk({
    id: "KB-IT-024", title: "Printer driver deployment failure", category: "IT Support", system: "Print Services", author: "Samuel Odhiambo", authorId: "u-so", owner: "IT Service Desk", version: "0.3", updated: -2, due: 180, status: "Technical Review",
    description: "Draft guidance for workstations that fail to receive the standard printer driver.",
    symptoms: "Printer does not appear after sign-in; driver installation error.",
    steps: ["Confirm the workstation is in the correct deployment group.", "Check the deployment status in the endpoint management console.", "Trigger a policy refresh and ask the user to sign in again."],
    escalation: "Escalate to Infrastructure if the deployment package reports errors for several devices.",
    tags: ["printer", "driver", "deployment"], related: ["KB-IT-007"],
  }),
  mk({
    id: "KB-NET-018", title: "VPN certificate renewal checks", category: "Network Operations", system: "Remote Access VPN", cls: "Restricted", author: "Brian Otieno", authorId: "u-bo", owner: "Network Operations", version: "0.5", updated: -3, due: 180, status: "Security Review",
    description: "Proposed checks before and after the VPN gateway certificate is renewed.",
    symptoms: "Certificate expiry warning on the VPN concentrator.",
    steps: ["Confirm expiry date and the approved change record.", "Validate the new certificate chain in the test profile.", "Monitor connection success rate for one hour after the change."],
    escalation: "Escalate to Network Operations and the SOC if clients report certificate warnings after renewal.",
    tags: ["vpn", "certificate", "renewal"], related: ["KB-NET-004"],
  }),
  mk({
    id: "KB-OPS-006", title: "ATS interface service health checks", category: "Trading Systems", system: "Automated Trading System (ATS)", cls: "Restricted", author: "Kingsley Mark", authorId: "u-km", owner: "Trading Systems Support", version: "0.4", updated: -1, due: 180, status: "Owner Approval",
    description: "Read-only health checks for the ATS interface services before escalating to the vendor.",
    symptoms: "Participants report slow order acknowledgement; interface status amber.",
    steps: ["Check interface status on the monitoring dashboard.", "Review queue depth trends for the last hour.", "Capture evidence and escalate; restarts require an approved change."],
    escalation: "Escalate to Trading Systems Support. No service restart without change approval.",
    tags: ["ats", "interface", "health", "service"], related: ["KB-ATS-001"],
  }),
  mk({
    id: "KB-IT-019", title: "Shared mailbox access request", category: "IT Support", system: "Email & Collaboration", author: "Grace Mutua", authorId: "u-gm", owner: "IT Service Desk", version: "1.0", updated: -1, due: 180, status: "Approved",
    description: "How to process a request for access to a shared mailbox.",
    symptoms: "User needs access to a team mailbox.",
    steps: ["Confirm written approval from the mailbox owner.", "Add the user to the mailbox access group.", "Ask the user to restart their mail client after 30 minutes."],
    escalation: "Escalate to the Collaboration administrator if the mailbox does not appear after two hours.",
    tags: ["mailbox", "email", "access", "shared"],
  }),
  mk({
    id: "KB-IT-030", title: "Meeting room display troubleshooting", category: "IT Support", system: "Meeting Rooms", author: "Kingsley Mark", authorId: "u-km", owner: "IT Service Desk", version: "0.1", updated: 0, due: 180, status: "Draft",
    description: "Working draft: common fixes for meeting room displays that do not show the laptop screen.",
    symptoms: "Display shows no signal when a laptop is connected.",
    steps: ["Check the input source on the display.", "Reseat the cable or try the wireless presentation option."],
    escalation: "Raise a facilities request if hardware is damaged.",
    tags: ["meeting", "display", "screen"],
  }),
  mk({
    id: "KB-IT-003", title: "Legacy desktop imaging procedure", category: "IT Support", system: "Workstations", owner: "IT Service Desk", version: "1.0", updated: -400, due: -200, status: "Archived",
    description: "Superseded imaging procedure kept for traceability.",
    symptoms: "Not applicable. Archived.",
    steps: ["Superseded by the modern provisioning process."],
    escalation: "None.",
    tags: ["imaging", "legacy"],
  }),
];
