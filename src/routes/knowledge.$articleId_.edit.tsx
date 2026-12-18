import { createFileRoute, Link } from "@tanstack/react-router";

import { ArticleEditor } from "@/components/knowledge/ArticleEditor";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { canEditArticle } from "@/lib/workflow";
import { useAppStore, useCurrentUser } from "@/store/app-store";

export const Route = createFileRoute("/knowledge/$articleId_/edit")({
  head: ({ params }) => ({
    meta: [
      { title: `Edit ${params.articleId} | NSE AI-KBMS` },
      { name: "description", content: "Edit a draft knowledge article." },
      { property: "og:title", content: `Edit ${params.articleId} | NSE AI-KBMS` },
      { property: "og:description", content: "Edit a draft knowledge article." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditArticle,
});

function EditArticle() {
  const { articleId } = Route.useParams();
  const user = useCurrentUser();
  const article = useAppStore((s) => s.articles.find((a) => a.id === articleId));
  if (!article)
    return (
      <div className="mt-16 text-center">
        <h1 className="text-xl font-semibold">Article not found</h1>
        <Link to="/knowledge" className="mt-2 inline-block text-sm text-info-fg hover:underline">Back to the library</Link>
      </div>
    );
  if (!canEditArticle(user, article)) return <AccessDenied what="edit this article in its current state" />;
  return (
    <div>
      <PageHeader title={`Edit ${article.id}`} description={article.title} />
      <ArticleEditor article={article} />
    </div>
  );
}
