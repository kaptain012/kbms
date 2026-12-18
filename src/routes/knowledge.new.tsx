import { createFileRoute } from "@tanstack/react-router";

import { ArticleEditor } from "@/components/knowledge/ArticleEditor";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { usePermission } from "@/hooks/use-permission";

export const Route = createFileRoute("/knowledge/new")({
  head: () => ({
    meta: [
      { title: "New knowledge article | NSE AI-KBMS" },
      { name: "description", content: "Draft a new IT knowledge article and submit it for review." },
      { property: "og:title", content: "New knowledge article | NSE AI-KBMS" },
      { property: "og:description", content: "Draft a new IT knowledge article and submit it for review." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewArticle,
});

function NewArticle() {
  const allowed = usePermission("article.create");
  if (!allowed) return <AccessDenied permission="article.create" />;
  return (
    <div>
      <PageHeader title="New knowledge article" description="Write the diagnostic sequence with evidence, then save a draft or submit it for technical review." />
      <ArticleEditor />
    </div>
  );
}
