import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/403")({
  head: () => pageHead("Access Restricted", "You do not have permission to view this page."),
  component: Unauthorized,
});

function Unauthorized() {
  return (
    <div className="min-h-screen grid place-items-center bg-background p-6">
      <div className="text-center max-w-md">
        <div className="h-16 w-16 rounded-2xl bg-destructive/10 text-destructive grid place-items-center mx-auto">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="mt-6 text-3xl font-display font-semibold">Access Restricted</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          You don't have permission to view this page. Contact your cooperative administrator if you think this is a mistake.
        </p>
        <Link to="/" className="inline-block mt-6 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
