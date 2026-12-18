import { offset } from "@/lib/format";
import type { AppNotification, AuditLog, Integration } from "@/types";

export const seedIntegrations: Integration[] = [
  { id: "sharepoint", name: "Microsoft SharePoint Online", purpose: "Approved knowledge article storage", stage: 1, mode: "Simulated", envVar: "SHAREPOINT_SITE_URL", enabled: true },
  { id: "lists", name: "Microsoft Lists", purpose: "Article metadata and review schedule", stage: 1, mode: "Simulated", envVar: "MS_LISTS_ID", enabled: true },
  { id: "powerautomate", name: "Power Automate", purpose: "Approval and publication flows", stage: 1, mode: "Simulated", envVar: "POWER_AUTOMATE_FLOW_URL", enabled: true },
  { id: "entra", name: "Microsoft Entra ID", purpose: "Sign-in, MFA and group-based access", stage: 1, mode: "Simulated", envVar: "ENTRA_TENANT_ID", enabled: true },
  { id: "aoai", name: "Azure OpenAI", purpose: "Grounded answer generation", stage: 2, mode: "Simulated", envVar: "AZURE_OPENAI_ENDPOINT", enabled: true },
  { id: "aisearch", name: "Azure AI Search", purpose: "Permission-aware retrieval index", stage: 2, mode: "Simulated", envVar: "AZURE_SEARCH_ENDPOINT", enabled: true },
  { id: "wazuh", name: "Wazuh", purpose: "Endpoint and host alerts (read-only)", stage: 3, mode: "Simulated", envVar: "WAZUH_API_URL", enabled: true },
  { id: "splunk", name: "Splunk", purpose: "Log analytics alerts (read-only)", stage: 3, mode: "Simulated", envVar: "SPLUNK_API_URL", enabled: true },
  { id: "itsm", name: "ITSM platform", purpose: "Incident tickets. Platform to be confirmed by NSE management", stage: 3, mode: "To be confirmed", envVar: "ITSM_API_URL", enabled: false },
];

export const seedAuditLogs: AuditLog[] = [
  { id: "AUD-0009", at: offset(0, -1), actor: "Kingsley Mark", role: "System Administrator", action: "Signed in (simulated, MFA satisfied)", target: "Session", outcome: "Success" },
  { id: "AUD-0008", at: offset(0, -2), actor: "Faith Njeri", role: "SOC Analyst", action: "Opened alert investigation", target: "SPL-2201", outcome: "Success" },
  { id: "AUD-0007", at: offset(0, -3), actor: "Grace Mutua", role: "Knowledge Contributor", action: "Attempted to open restricted article", target: "KB-SOC-003", outcome: "Denied" },
  { id: "AUD-0006", at: offset(0, -5), actor: "Faith Njeri", role: "SOC Analyst", action: "Approved ITSM ticket draft", target: "INC-10417", outcome: "Success" },
  { id: "AUD-0005", at: offset(-1), actor: "Amina Wanjiru", role: "Knowledge Manager", action: "Owner approval granted", target: "KB-IT-019", outcome: "Success" },
  { id: "AUD-0004", at: offset(-1, -2), actor: "Kingsley Mark", role: "IT Support Associate", action: "Submitted article for review", target: "KB-OPS-006", outcome: "Success" },
  { id: "AUD-0003", at: offset(-2), actor: "Samuel Odhiambo", role: "IT Support Associate", action: "AI assistant query answered with citations", target: "KB-NET-004", outcome: "Success" },
  { id: "AUD-0002", at: offset(-3), actor: "Peter Mwangi", role: "IT Support Associate", action: "Sign-in blocked: account disabled", target: "Session", outcome: "Denied" },
  { id: "AUD-0001", at: offset(-4), actor: "Amina Wanjiru", role: "Knowledge Manager", action: "Published article", target: "KB-SOC-003", outcome: "Success" },
];

export const seedNotifications: AppNotification[] = [
  { id: "n3", at: offset(0, -0.4), title: "High severity alert", body: "WAZ-1042 Repeated login attempts on ATS-GW-01.", read: false, tone: "crit" },
  { id: "n2", at: offset(0, -2), title: "Review due soon", body: "KB-NET-002 is due for periodic review in 5 days.", read: false, tone: "warn" },
  { id: "n1", at: offset(-1), title: "Awaiting owner approval", body: "KB-OPS-006 ATS interface service health checks.", read: true, tone: "info" },
];
