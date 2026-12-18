import { offset } from "@/lib/format";
import type { AlertStatus, SecurityAlert, Severity } from "@/types";

interface Seed {
  id: string; h: number; rule: string; kind: SecurityAlert["kind"]; severity: Severity; asset: string; status: AlertStatus; analyst: string;
  playbook: string | null; related?: string[]; details: [string, string][]; ticket?: string;
}
const mk = (s: Seed): SecurityAlert => ({
  id: s.id, timestamp: offset(0, -s.h), source: s.id.startsWith("WAZ") ? "Wazuh" : "Splunk", rule: s.rule, kind: s.kind, severity: s.severity,
  asset: s.asset, status: s.status, analyst: s.analyst, playbookId: s.playbook, relatedArticleIds: s.related ?? [], ticketId: s.ticket ?? null,
  details: s.details.map(([label, value]) => ({ label, value })),
});

/** Synthetic, sanitised alerts. Hostnames, accounts and addresses are placeholders. */
export const seedAlerts: SecurityAlert[] = [
  mk({ id: "WAZ-1042", h: 0.4, rule: "Repeated login attempts against one account", kind: "authentication", severity: "High", asset: "ATS-GW-01", status: "New", analyst: "Unassigned", playbook: "KB-SOC-003", related: ["KB-ATS-001", "KB-ITSM-001"], details: [["Account", "trader-***-17 (masked)"], ["Source address", "10.x.x.44 (internal range)"], ["Failed attempts", "23 in 5 minutes"], ["Last outcome", "Failure"], ["Rule ID", "5712"]] }),
  mk({ id: "SPL-2201", h: 1.1, rule: "Authentication anomaly: sign-in from new location", kind: "authentication", severity: "Medium", asset: "VPN-CON-02", status: "Investigating", analyst: "Faith Njeri", playbook: "KB-SOC-003", related: ["KB-NET-004"], details: [["Account", "fin-user-*** (masked)"], ["Source address", "External, geolocation changed"], ["MFA result", "Passed"], ["Search", "auth_anomaly_v2"]] }),
  mk({ id: "WAZ-1043", h: 7, rule: "Endpoint policy deviation: disk encryption disabled", kind: "policy", severity: "Low", asset: "LT-TRD-0231", status: "Escalated", analyst: "Faith Njeri", playbook: "KB-SOC-009", related: ["KB-SOC-007"], ticket: "INC-10412", details: [["Check", "Disk encryption enabled"], ["Result", "Failed"], ["Device owner", "Trading floor (masked)"], ["Agent version", "4.7.x"]] }),
  mk({ id: "WAZ-1039", h: 5, rule: "Suspicious script execution blocked", kind: "endpoint", severity: "Critical", asset: "WS-FIN-0112", status: "Escalated", analyst: "Faith Njeri", playbook: "KB-SOC-007", related: ["KB-SOC-009"], ticket: "INC-10417", details: [["Process", "script host (masked path)"], ["File hash", "9f2c…a71e (truncated)"], ["Action", "Blocked and quarantined"], ["User", "fin-user-*** (masked)"]] }),
  mk({ id: "SPL-2204", h: 2.2, rule: "Privileged account sign-in outside change window", kind: "authentication", severity: "Critical", asset: "DC-NBO-01", status: "New", analyst: "Unassigned", playbook: "KB-SOC-003", related: ["KB-ITSM-001"], details: [["Account", "adm-*** (masked)"], ["Time", "Outside approved window"], ["Source", "Jump host JH-02"], ["Search", "priv_signin_window"]] }),
  mk({ id: "WAZ-1044", h: 3.1, rule: "Unusual outbound DNS volume", kind: "network", severity: "Medium", asset: "WS-MOP-0077", status: "New", analyst: "Unassigned", playbook: null, details: [["Queries", "4,120 in 10 minutes"], ["Destination", "External resolver (masked)"], ["Rule ID", "87105"]] }),
  mk({ id: "SPL-2198", h: 9, rule: "Multiple failed VPN sign-ins", kind: "authentication", severity: "High", asset: "VPN-CON-01", status: "Investigating", analyst: "Faith Njeri", playbook: "KB-SOC-003", related: ["KB-NET-004"], details: [["Account", "ops-user-*** (masked)"], ["Failed attempts", "14 in 10 minutes"], ["Source address", "External (masked)"]] }),
  mk({ id: "WAZ-1036", h: 14, rule: "Malware detection: trojan signature", kind: "endpoint", severity: "High", asset: "LT-HR-0045", status: "Closed", analyst: "Faith Njeri", playbook: "KB-SOC-007", details: [["Detection", "Generic trojan (signature)"], ["Action", "Quarantined"], ["File hash", "41bd…09cc (truncated)"]] }),
  mk({ id: "WAZ-1035", h: 20, rule: "Endpoint agent outdated", kind: "policy", severity: "Low", asset: "WS-MOP-0031", status: "Closed", analyst: "Faith Njeri", playbook: "KB-SOC-009", details: [["Agent version", "4.3.x"], ["Required", "4.7.x"]] }),
  mk({ id: "SPL-2190", h: 26, rule: "Service account lockout loop", kind: "authentication", severity: "Medium", asset: "APP-RPT-03", status: "Closed", analyst: "Faith Njeri", playbook: "KB-SOC-003", related: ["KB-ATS-001"], details: [["Account", "svc-report-*** (masked)"], ["Lockouts", "6 in 6 hours"]] }),
  mk({ id: "WAZ-1031", h: 31, rule: "USB storage device connected", kind: "endpoint", severity: "Low", asset: "WS-FIN-0090", status: "Closed", analyst: "Faith Njeri", playbook: "KB-SOC-009", details: [["Device class", "Mass storage"], ["Policy", "Blocked"]] }),
  mk({ id: "SPL-2185", h: 40, rule: "Firewall deny spike from participant range", kind: "network", severity: "Medium", asset: "FW-EDGE-01", status: "Investigating", analyst: "Faith Njeri", playbook: null, details: [["Denied connections", "1,870 in 15 minutes"], ["Source", "Participant range (masked)"]] }),
];
