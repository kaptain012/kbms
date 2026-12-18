import { Link } from "@tanstack/react-router";
import { FileText, Lock } from "lucide-react";

import { isApprovedKnowledgeFor } from "@/auth/permissions";
import { useAppStore } from "@/store/app-store";

/** Links to approved articles the current role may open; restricted ones are only counted. */
export function ArticleRefs({ ids, empty = "No approved article is linked." }: { ids: string[]; empty?: string }) {
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const found = ids.map((id) => articles.find((a) => a.id === id));
  const visible = found.filter((a) => !!a && isApprovedKnowledgeFor(role, a));
  const hidden = ids.length - visible.length;
  if (ids.length === 0) return <p className="text-sm text-muted-foreground">{empty}</p>;
  return (
    <ul className="space-y-2">
      {visible.map((a) =>
        a ? (
          <li key={a.id}>
            <Link
              to="/knowledge/$articleId"
              params={{ articleId: a.id }}
              className="flex items-start gap-2 rounded-lg border bg-background px-3 py-2 text-sm hover:border-brand-blue/50"
            >
              <FileText className="mt-0.5 size-4 shrink-0 text-info-fg" />
              <span className="min-w-0">
                <span className="font-mono text-xs text-muted-foreground">{a.id} · v{a.version}</span>
                <span className="block font-medium">{a.title}</span>
              </span>
            </Link>
          </li>
        ) : null,
      )}
      {hidden > 0 && (
        <li className="flex items-center gap-2 text-xs text-muted-foreground">
          <Lock className="size-3.5" /> {hidden} linked article{hidden === 1 ? "" : "s"} not shown for your role
        </li>
      )}
    </ul>
  );
}
