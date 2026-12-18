import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, FilePlus2, Lock, Search, ThumbsUp } from "lucide-react";
import { useMemo } from "react";

import { hasClearance, isApprovedKnowledgeFor } from "@/auth/permissions";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useDemoLoading } from "@/hooks/use-demo-loading";
import { usePermission } from "@/hooks/use-permission";
import { daysUntil, fmtDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { scoreArticle, tokenize } from "@/services/ai/rag";
import { useAppStore } from "@/store/app-store";

export const Route = createFileRoute("/knowledge/")({
  validateSearch: (search: Record<string, unknown>): { q?: string; category?: string } => {
    const out: { q?: string; category?: string } = {};
    const q = search["q"];
    const category = search["category"];
    if (typeof q === "string" && q) out.q = q.slice(0, 100);
    if (typeof category === "string" && category) out.category = category;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Knowledge Library | NSE AI-KBMS" },
      { name: "description", content: "Search approved IT procedures, runbooks and SOC playbooks by keyword and category." },
      { property: "og:title", content: "Knowledge Library | NSE AI-KBMS" },
      { property: "og:description", content: "Search approved IT procedures, runbooks and SOC playbooks by keyword and category." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Library,
});

function Library() {
  const { q = "", category = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const categories = useAppStore((s) => s.categories);
  const canRead = usePermission("knowledge.read");
  const canCreate = usePermission("article.create");
  const loading = useDemoLoading(`${q}|${category}`, 300);

  const published = useMemo(() => articles.filter((a) => a.status === "Published"), [articles]);
  const visible = useMemo(() => published.filter((a) => isApprovedKnowledgeFor(role, a)), [published, role]);
  const hidden = published.filter((a) => !hasClearance(role, a.classification)).length;

  const results = useMemo(() => {
    const tokens = tokenize(q);
    return visible
      .filter((a) => category === "All" || a.category === category)
      .map((a) => ({ a, s: tokens.length ? scoreArticle(tokens, a) + (a.id.toLowerCase().includes(q.toLowerCase()) ? 10 : 0) : 1 }))
      .filter((x) => x.s > 0)
      .sort((x, y) => y.s - x.s || y.a.views - x.a.views)
      .map((x) => x.a);
  }, [visible, q, category]);

  if (!canRead) return <AccessDenied permission="knowledge.read" />;

  const setSearch = (patch: { q?: string; category?: string }) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev, ...patch };
        if (!next.q) delete next.q;
        if (!next.category || next.category === "All") delete next.category;
        return next;
      },
    });

  return (
    <div>
      <PageHeader
        title="Knowledge Library"
        description="Approved, versioned IT procedures. Only published articles that your role is cleared for appear here."
        actions={
          canCreate ? (
            <Button asChild>
              <Link to="/knowledge/new">
                <FilePlus2 className="size-4" /> New article
              </Link>
            </Button>
          ) : null
        }
      />

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={q}
          onChange={(e) => setSearch({ q: e.target.value })}
          placeholder="Search ATS login, printer setup, network outage…"
          className="h-12 rounded-xl bg-card pl-12 text-base shadow-card"
          aria-label="Search the knowledge library"
          maxLength={100}
        />
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Categories">
        {["All", ...categories].map((c) => {
          const count = c === "All" ? visible.length : visible.filter((a) => a.category === c).length;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={category === c}
              onClick={() => setSearch({ category: c })}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm transition-colors",
                category === c ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-brand-blue/50",
              )}
            >
              {c} <span className="opacity-60">{count}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <span>
          {results.length} approved article{results.length === 1 ? "" : "s"}
          {q ? ` matching “${q}”` : ""}
        </span>
        {hidden > 0 && (
          <span className="inline-flex items-center gap-1.5 text-xs">
            <Lock className="size-3.5" /> {hidden} article{hidden === 1 ? "" : "s"} in restricted libraries not shown for your role
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52 rounded-2xl" />)
          : results.map((a) => {
              const due = daysUntil(a.reviewDue);
              return (
                <Link
                  key={a.id}
                  to="/knowledge/$articleId"
                  params={{ articleId: a.id }}
                  className="group flex flex-col rounded-2xl border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-blue/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-muted-foreground">{a.id}</span>
                    <StatusPill status={a.classification} />
                  </div>
                  <h2 className="mt-2 text-base font-semibold group-hover:text-info-fg">{a.title}</h2>
                  <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.description}</p>
                  <div className="mt-3 text-xs text-muted-foreground">
                    {a.category} · {a.affectedSystem}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-3 text-xs text-muted-foreground">
                    <StatusPill status="Approved" />
                    <span>v{a.version}</span>
                    <span className={due <= 30 ? "font-medium text-warn-fg" : ""}>
                      {due < 0 ? "Review overdue" : `Review ${fmtDate(a.reviewDue)}`}
                    </span>
                    <span className="ml-auto inline-flex items-center gap-1"><Eye className="size-3.5" />{a.views}</span>
                    <span className="inline-flex items-center gap-1"><ThumbsUp className="size-3.5" />{a.helpful}</span>
                  </div>
                </Link>
              );
            })}
      </div>
      {!loading && results.length === 0 && (
        <div className="mt-4 rounded-2xl border border-dashed p-10 text-center">
          <p className="font-medium">No approved article found</p>
          <p className="mt-1 text-sm text-muted-foreground">Try another keyword, or submit a new article so the gap can be documented.</p>
        </div>
      )}
    </div>
  );
}
