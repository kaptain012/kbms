import { useNavigate } from "@tanstack/react-router";
import { FileText, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { isApprovedKnowledgeFor } from "@/auth/permissions";
import { StatusPill } from "@/components/shared/Pill";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useAppStore } from "@/store/app-store";

import { NAV_GROUPS } from "./nav";

export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const visible = useMemo(() => articles.filter((a) => isApprovedKnowledgeFor(role, a)), [articles, role]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-9 items-center justify-center gap-2 rounded-lg border bg-background text-sm text-muted-foreground transition-colors hover:border-brand-blue/50 md:w-64 md:justify-start md:px-3 lg:w-80"
        aria-label="Search knowledge"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 text-left md:inline">Search approved knowledge…</span>
        <kbd className="hidden rounded border bg-muted px-1.5 font-mono text-[10px] lg:inline">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search ATS login, VPN, printer, switch…" />
        <CommandList>
          <CommandEmpty>No approved article matches for your role.</CommandEmpty>
          <CommandGroup heading="Approved knowledge articles">
            {visible.map((a) => (
              <CommandItem
                key={a.id}
                value={`${a.id} ${a.title} ${a.tags.join(" ")} ${a.category}`}
                onSelect={() => {
                  setOpen(false);
                  void navigate({ to: "/knowledge/$articleId", params: { articleId: a.id } });
                }}
              >
                <FileText className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs text-muted-foreground">{a.id}</span>
                <span className="min-w-0 flex-1 truncate">{a.title}</span>
                <StatusPill status={a.classification} />
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Go to">
            {NAV_GROUPS.flatMap((g) => g.items).map((item) => (
              <CommandItem
                key={item.to}
                value={`go ${item.title}`}
                onSelect={() => {
                  setOpen(false);
                  void navigate({ to: item.to });
                }}
              >
                <item.icon className="size-4 text-muted-foreground" />
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
