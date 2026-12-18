import {
  Bot,
  BookOpen,
  ClipboardCheck,
  LayoutDashboard,
  LifeBuoy,
  Map,
  Settings,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import type { Permission } from "@/auth/permissions";
import type { AppPath } from "@/components/shared/KpiCard";

export interface NavItem {
  title: string;
  to: AppPath;
  icon: LucideIcon;
  permission?: Permission;
}

export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Stage 1 · Knowledge",
    items: [
      { title: "Executive Dashboard", to: "/", icon: LayoutDashboard },
      { title: "Knowledge Library", to: "/knowledge", icon: BookOpen, permission: "knowledge.read" },
      { title: "Approvals", to: "/approvals", icon: ClipboardCheck },
    ],
  },
  {
    label: "Stage 2 · AI",
    items: [{ title: "AI Assistant", to: "/assistant", icon: Bot, permission: "assistant.use" }],
  },
  {
    label: "Stage 3 · Security & ITSM",
    items: [
      { title: "SOC Dashboard", to: "/soc", icon: ShieldCheck, permission: "soc.view" },
      { title: "Incidents", to: "/incidents", icon: LifeBuoy, permission: "incident.view" },
    ],
  },
  {
    label: "Governance",
    items: [
      { title: "Administration", to: "/admin", icon: Settings, permission: "admin.view" },
      { title: "Roadmap", to: "/roadmap", icon: Map },
    ],
  },
];

export const PAGE_TITLES: Record<string, string> = {
  knowledge: "Knowledge Library",
  new: "New article",
  edit: "Edit",
  assistant: "AI Assistant",
  soc: "SOC Dashboard",
  incidents: "Incidents",
  approvals: "Approvals",
  admin: "Administration",
  roadmap: "Roadmap",
};
