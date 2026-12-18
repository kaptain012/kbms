import { offset } from "@/lib/format";
import type { Incident, IncidentStatus, Priority } from "@/types";

interface Seed {
  id: string; title: string; description: string; service: string; type: string; priority: Priority; status: IncidentStatus;
  assignee: string; reporter: string; department: string; openedH: number; slaH: number; resolvedH?: number; related: string[]; resolution?: string; alert?: string;
}
const mk = (s: Seed): Incident => ({
  id: s.id, title: s.title, description: s.description, service: s.service, type: s.type, priority: s.priority, status: s.status,
  assignee: s.assignee, reporter: s.reporter, department: s.department,
  openedAt: offset(0, -s.openedH), slaDueAt: offset(0, -s.openedH + s.slaH), resolvedAt: s.resolvedH === undefined ? null : offset(0, -s.resolvedH),
  relatedArticleIds: s.related, resolution: s.resolution ?? "", sourceAlertId: s.alert ?? null, escalatedTo: s.status === "Escalated" ? "Trading Systems Support" : null,
  history: [
    { at: offset(0, -s.openedH), actor: s.reporter, text: "Incident logged through the service desk." },
    { at: offset(0, -s.openedH + 0.2), actor: "Service Desk", text: `Classified as ${s.priority} and assigned to ${s.assignee}.` },
    ...(s.resolvedH === undefined ? [] : [{ at: offset(0, -s.resolvedH), actor: s.assignee, text: "Resolved and confirmed with the user." }]),
  ],
});

/** Synthetic incidents for demonstration only. */
export const seedIncidents: Incident[] = [
  mk({ id: "INC-10421", title: "Trading participant unable to sign in to ATS", description: "A broker dealer reports two traders cannot authenticate to the ATS front end since 08:10.", service: "ATS", type: "ATS authentication", priority: "P2", status: "Escalated", assignee: "Samuel Odhiambo", reporter: "Participant Support", department: "Trading", openedH: 0.8, slaH: 4, related: ["KB-ATS-001", "KB-ITSM-001"] }),
  mk({ id: "INC-10420", title: "VPN disconnects every few minutes", description: "Remote finance user reports the VPN drops repeatedly while on home broadband.", service: "VPN", type: "VPN failures", priority: "P3", status: "In Progress", assignee: "Kingsley Mark", reporter: "Mercy Chebet", department: "Finance", openedH: 3, slaH: 8, related: ["KB-NET-004"] }),
  mk({ id: "INC-10419", title: "3rd floor printer queue stuck", description: "Jobs sent to the 3rd floor printer remain in the queue.", service: "Printing", type: "Printer support", priority: "P4", status: "New", assignee: "Unassigned", reporter: "John Kamau", department: "Market Operations", openedH: 1.5, slaH: 24, related: ["KB-IT-007"] }),
  mk({ id: "INC-10418", title: "Access switch offline on 2nd floor", description: "Monitoring reports an access switch unavailable; twelve desks have no connectivity.", service: "Network", type: "Network connectivity", priority: "P2", status: "In Progress", assignee: "Brian Otieno", reporter: "Monitoring", department: "IT Operations", openedH: 2.6, slaH: 4, related: ["KB-NET-002", "KB-ITSM-001"] }),
  mk({ id: "INC-10417", title: "Endpoint agent reports suspicious script", description: "Endpoint protection flagged a script on a finance workstation. Draft raised from a SOC alert.", service: "Endpoint", type: "Endpoint security alerts", priority: "P2", status: "In Progress", assignee: "Faith Njeri", reporter: "SOC", department: "Risk & Compliance", openedH: 5, slaH: 4, related: ["KB-SOC-007"], alert: "WAZ-1039" }),
  mk({ id: "INC-10416", title: "ATS password expired for market operations user", description: "User cannot sign in after password expiry.", service: "ATS", type: "ATS authentication", priority: "P3", status: "Resolved", assignee: "Samuel Odhiambo", reporter: "Ann Wambui", department: "Market Operations", openedH: 26, slaH: 8, resolvedH: 24, related: ["KB-IT-011", "KB-ATS-001"], resolution: "Identity verified and password reset following KB-IT-011. User confirmed access." }),
  mk({ id: "INC-10415", title: "VPN client fails after update", description: "Three users report the VPN client will not start after a laptop update.", service: "VPN", type: "VPN failures", priority: "P3", status: "Pending", assignee: "Brian Otieno", reporter: "Service Desk", department: "IT Operations", openedH: 20, slaH: 24, related: ["KB-NET-004"] }),
  mk({ id: "INC-10414", title: "Intermittent Wi-Fi in boardroom", description: "Presenters lose Wi-Fi during meetings in the boardroom.", service: "Network", type: "Network connectivity", priority: "P4", status: "Resolved", assignee: "Brian Otieno", reporter: "Executive Office", department: "Finance", openedH: 50, slaH: 24, resolvedH: 31, related: ["KB-NET-002"], resolution: "Access point channel overlap corrected under an approved standard change." }),
  mk({ id: "INC-10413", title: "Printer driver missing on new laptop", description: "New starter cannot see the floor printer.", service: "Printing", type: "Printer support", priority: "P4", status: "Resolved", assignee: "Kingsley Mark", reporter: "HR", department: "Finance", openedH: 72, slaH: 24, resolvedH: 66, related: ["KB-IT-007"], resolution: "Device added to the deployment group; driver installed after policy refresh." }),
  mk({ id: "INC-10412", title: "Disk encryption disabled on laptop", description: "Baseline check failed on a trading floor laptop.", service: "Endpoint", type: "Endpoint security alerts", priority: "P3", status: "New", assignee: "Unassigned", reporter: "SOC", department: "Trading", openedH: 7, slaH: 8, related: ["KB-SOC-009"], alert: "WAZ-1043" }),
  mk({ id: "INC-10411", title: "Repeated ATS lockouts for one account", description: "Service account used by a reporting tool locks out every hour.", service: "ATS", type: "ATS authentication", priority: "P3", status: "In Progress", assignee: "Samuel Odhiambo", reporter: "Trading Systems Support", department: "Trading", openedH: 9, slaH: 8, related: ["KB-ATS-001"] }),
  mk({ id: "INC-10410", title: "Site-to-site link latency to DR site", description: "Latency above threshold on the DR replication link.", service: "Network", type: "Network connectivity", priority: "P2", status: "Resolved", assignee: "Brian Otieno", reporter: "Monitoring", department: "IT Operations", openedH: 96, slaH: 4, resolvedH: 93, related: ["KB-NET-002", "KB-DR-002"], resolution: "Carrier confirmed a fault; traffic moved to the secondary link and restored." }),
];
