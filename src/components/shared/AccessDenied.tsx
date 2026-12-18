import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";

import { PERMISSIONS, type Permission } from "@/auth/permissions";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/store/app-store";

export function AccessDenied({ permission, what }: { permission?: Permission; what?: string }) {
  const user = useCurrentUser();
  return (
    <div className="mx-auto mt-16 max-w-lg rounded-2xl border bg-card p-8 text-center shadow-card">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-crit/12 text-crit-fg">
        <ShieldAlert className="size-7" />
      </div>
      <h1 className="mt-4 text-xl font-semibold">Access restricted</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        The <strong className="text-foreground">{user.role}</strong> role is not authorised to{" "}
        {what ?? (permission ? PERMISSIONS[permission].toLowerCase() : "view this content")}.
      </p>
      <p className="mt-3 text-xs text-muted-foreground">
        Simulated check for the demo. In production this is enforced by the backend and data services, and the
        attempt is written to the audit log.
      </p>
      <Button asChild className="mt-6">
        <Link to="/">Back to dashboard</Link>
      </Button>
    </div>
  );
}
