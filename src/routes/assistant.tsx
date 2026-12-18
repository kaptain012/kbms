import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant | NSE AI-KBMS" },
      { name: "description", content: "Grounded, permission-aware answers from approved knowledge articles, with source citations." },
      { property: "og:title", content: "AI Assistant | NSE AI-KBMS" },
      { property: "og:description", content: "Grounded, permission-aware answers from approved knowledge articles, with source citations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="AI Assistant" description="Grounded, permission-aware answers from approved knowledge articles, with source citations." />
      <Panel>
        <p className="py-10 text-center text-sm text-muted-foreground">This module has not been built yet.</p>
      </Panel>
    </div>
  );
}
