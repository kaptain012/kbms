import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Administration | NSE AI-KBMS" },
      { name: "description", content: "Users, roles, permissions, categories, integrations, settings and audit logs." },
      { property: "og:title", content: "Administration | NSE AI-KBMS" },
      { property: "og:description", content: "Users, roles, permissions, categories, integrations, settings and audit logs." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Administration" description="Users, roles, permissions, categories, integrations, settings and audit logs." />
      <Panel>
        <p className="py-10 text-center text-sm text-muted-foreground">This module has not been built yet.</p>
      </Panel>
    </div>
  );
}
