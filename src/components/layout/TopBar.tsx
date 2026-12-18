import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, ChevronRight, LogOut, Moon, ShieldCheck, Sun, UserCog } from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useTheme } from "@/hooks/use-theme";
import { initials, relTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAppStore, useCurrentUser } from "@/store/app-store";
import { ROLES, type Role } from "@/types";

import { GlobalSearch } from "./GlobalSearch";
import { PAGE_TITLES } from "./nav";

const DOT: Record<string, string> = { ok: "bg-ok", warn: "bg-warn", info: "bg-info", crit: "bg-crit" };

function Breadcrumbs() {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const parts = pathname.split("/").filter(Boolean);
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-1.5 text-sm xl:flex">
      <Link to="/" className="text-muted-foreground hover:text-foreground">
        Home
      </Link>
      {parts.length === 0 ? (
        <>
          <ChevronRight className="size-3.5 text-muted-foreground" />
          <span className="font-medium">Executive Dashboard</span>
        </>
      ) : (
        parts.map((p, i) => (
          <span key={`${p}-${i}`} className="flex min-w-0 items-center gap-1.5">
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" />
            <span className={cn("truncate", i === parts.length - 1 ? "font-medium" : "text-muted-foreground")}>
              {PAGE_TITLES[p] ?? p}
            </span>
          </span>
        ))
      )}
    </nav>
  );
}

function Notifications() {
  const notifications = useAppStore((s) => s.notifications);
  const markAllRead = useAppStore((s) => s.markAllRead);
  const unread = notifications.filter((n) => !n.read).length;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Notifications, ${unread} unread`}>
          <Bell className="size-[18px]" />
          {unread > 0 && (
            <span className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-crit text-[10px] font-semibold text-destructive-foreground">
              {unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <div className="text-sm font-semibold">Notification centre</div>
          <button type="button" className="text-xs text-info-fg hover:underline" onClick={markAllRead}>
            Mark all read
          </button>
        </div>
        <ul className="max-h-80 overflow-y-auto">
          {notifications.map((n) => (
            <li key={n.id} className={cn("flex gap-3 border-b px-4 py-3 last:border-0", !n.read && "bg-accent/50")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[n.tone])} />
              <div className="min-w-0">
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-muted-foreground">{n.body}</div>
                <div className="mt-1 text-[11px] text-muted-foreground">{relTime(n.at)}</div>
              </div>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

export function TopBar() {
  const user = useCurrentUser();
  const setRole = useAppStore((s) => s.setRole);
  const { theme, toggle } = useTheme();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b bg-background/85 px-3 backdrop-blur-md sm:gap-3 sm:px-5">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <GlobalSearch />
        <Select
          value={user.role}
          onValueChange={(v) => {
            setRole(v as Role);
            toast.info(`Now viewing as ${v}`, { description: "Simulated role switch for the demo." });
          }}
        >
          <SelectTrigger className="h-9 w-[150px] gap-1 sm:w-[210px]" aria-label="Demo role">
            <UserCog className="size-4 shrink-0 text-muted-foreground" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {r}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" onClick={toggle} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          {theme === "dark" ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
        </Button>
        <Notifications />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="rounded-full focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40" aria-label="User menu">
              <Avatar className="size-9">
                <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                  {initials(user.name)}
                </AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>
              <div className="text-sm font-semibold">{user.name}</div>
              <div className="text-xs font-normal text-muted-foreground">{user.role}</div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <div className="flex items-start gap-2 px-2 py-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok-fg" />
              Simulated session. Production sign-in uses Microsoft Entra ID with MFA.
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link to="/admin">Administration</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => toast.info("Sign-out is simulated in this prototype.")}>
              <LogOut className="size-4" /> Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
