import { Link, useRouterState } from "@tanstack/react-router";
import { Lock } from "lucide-react";

import { can } from "@/auth/permissions";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useAppStore } from "@/store/app-store";

import { NAV_GROUPS } from "./nav";

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="14" className="fill-sidebar-accent" />
      <rect x="14" y="34" width="8" height="16" rx="2" className="fill-sidebar-primary" />
      <rect x="28" y="24" width="8" height="26" rx="2" className="fill-sidebar-foreground" />
      <rect x="42" y="14" width="8" height="36" rx="2" className="fill-sidebar-primary" />
    </svg>
  );
}

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const role = useAppStore((s) => s.role);
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const isActive = (to: string) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b border-sidebar-border">
        <Link to="/" className="flex items-center gap-3 px-1 py-2" onClick={() => setOpenMobile(false)}>
          <BrandMark className="size-9 shrink-0" />
          {!collapsed && (
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-semibold text-sidebar-foreground">NSE AI-KBMS</div>
              <div className="truncate text-[11px] text-sidebar-foreground/60">IT Knowledge Hub · Prototype</div>
            </div>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {NAV_GROUPS.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-[10px] uppercase tracking-wider text-sidebar-foreground/50">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const allowed = !item.permission || can(role, item.permission);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive(item.to)}
                        tooltip={allowed ? item.title : `${item.title} (restricted for this role)`}
                        className="data-[active=true]:bg-sidebar-accent data-[active=true]:shadow-[inset_3px_0_0_var(--sidebar-primary)]"
                      >
                        <Link to={item.to} onClick={() => setOpenMobile(false)} className={allowed ? "" : "opacity-50"}>
                          <item.icon className="size-4" />
                          <span>{item.title}</span>
                          {!allowed && <Lock className="ml-auto size-3.5" aria-label="Restricted" />}
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      {!collapsed && (
        <SidebarFooter className="border-t border-sidebar-border">
          <div className="rounded-lg bg-sidebar-accent/60 p-3 text-[11px] leading-relaxed text-sidebar-foreground/75">
            <div className="font-semibold text-sidebar-primary">Demonstration prototype</div>
            Synthetic data and simulated integrations. Not an NSE production system.
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
