export const ROLES = [
  "IT Support Associate",
  "Systems Administrator",
  "SOC Analyst",
  "Knowledge Contributor",
  "Knowledge Reviewer",
  "Knowledge Manager",
  "System Administrator",
  "Read-only Auditor",
] as const;
export type Role = (typeof ROLES)[number];

export const CATEGORIES = [
  "IT Support",
  "Infrastructure",
  "Network Operations",
  "Trading Systems",
  "Market Surveillance",
  "Clearing and Depository Systems",
  "Cybersecurity",
  "Business Continuity",
  "Disaster Recovery",
] as const;

export const CLASSIFICATIONS = ["Internal", "Restricted", "SOC Restricted"] as const;
export type Classification = (typeof CLASSIFICATIONS)[number];

export type ArticleStatus =
  | "Draft"
  | "Technical Review"
  | "Security Review"
  | "Owner Approval"
  | "Approved"
  | "Published"
  | "Changes Requested"
  | "Rejected"
  | "Archived";

export interface ArticleVersion {
  version: string;
  date: string;
  author: string;
  summary: string;
}

export interface ApprovalEvent {
  id: string;
  at: string;
  actor: string;
  actorRole: string;
  action: string;
  toStatus: ArticleStatus;
  comment: string;
}

export interface Attachment {
  name: string;
  size: string;
}

export interface Article {
  id: string;
  title: string;
  description: string;
  category: string;
  affectedSystem: string;
  classification: Classification;
  authorId: string;
  author: string;
  owner: string;
  version: string;
  lastUpdated: string;
  reviewDue: string;
  status: ArticleStatus;
  symptoms: string;
  procedure: string[];
  escalation: string;
  tags: string[];
  attachments: Attachment[];
  versions: ArticleVersion[];
  history: ApprovalEvent[];
  relatedIds: string[];
  helpful: number;
  notHelpful: number;
  views: number;
}

export interface ArticleInput {
  title: string;
  description: string;
  category: string;
  affectedSystem: string;
  classification: Classification;
  owner: string;
  symptoms: string;
  procedure: string[];
  escalation: string;
  tags: string[];
}

export type Priority = "P1" | "P2" | "P3" | "P4";
export type IncidentStatus = "New" | "In Progress" | "Pending" | "Escalated" | "Resolved";

export interface HistoryEntry {
  at: string;
  actor: string;
  text: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  service: string;
  type: string;
  priority: Priority;
  status: IncidentStatus;
  assignee: string;
  reporter: string;
  department: string;
  openedAt: string;
  slaDueAt: string;
  resolvedAt: string | null;
  relatedArticleIds: string[];
  history: HistoryEntry[];
  resolution: string;
  sourceAlertId: string | null;
  escalatedTo: string | null;
}

export type Severity = "Critical" | "High" | "Medium" | "Low";
export type AlertStatus = "New" | "Investigating" | "Escalated" | "Closed";

export interface SecurityAlert {
  id: string;
  timestamp: string;
  source: "Wazuh" | "Splunk";
  rule: string;
  kind: "authentication" | "endpoint" | "network" | "policy";
  severity: Severity;
  asset: string;
  status: AlertStatus;
  analyst: string;
  details: { label: string; value: string }[];
  playbookId: string | null;
  relatedArticleIds: string[];
  ticketId: string | null;
}

export interface AppNotification {
  id: string;
  at: string;
  title: string;
  body: string;
  read: boolean;
  tone: "info" | "ok" | "warn" | "crit";
}

export interface AuditLog {
  id: string;
  at: string;
  actor: string;
  role: string;
  action: string;
  target: string;
  outcome: "Success" | "Denied";
}

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  status: "Active" | "Disabled";
  mfa: boolean;
  lastSignIn: string;
}

export interface Integration {
  id: string;
  name: string;
  purpose: string;
  stage: 1 | 2 | 3;
  mode: string;
  envVar: string;
  enabled: boolean;
}
