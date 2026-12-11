import type { UseQueryResult } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertCircle, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, errorMessage } from "@/lib/api/client";
import { useCan } from "@/lib/auth/session";
import { label } from "@/lib/format";

export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-16 w-full rounded-xl" />
      ))}
    </div>
  );
}

export function ErrorNote({ error, retry }: { error: unknown; retry?: () => void }) {
  const locked = error instanceof ApiError && error.code === "PLAN_FEATURE_UNAVAILABLE";
  const plan = locked ? (error.details as { requiredPlan?: string } | undefined)?.requiredPlan : "";
  const Icon = locked ? Lock : AlertCircle;
  const canChangePlan = useCan()("settings.manage");
  return (
    <Card role="alert" className="p-8 flex flex-col items-center gap-3 text-center">
      <Icon className={`size-8 ${locked ? "text-primary" : "text-destructive"}`} />
      <div className="font-semibold text-foreground">
        {locked ? "Upgrade your plan" : "This couldn't be loaded"}
      </div>
      <p className="text-sm text-muted-foreground max-w-md">
        {errorMessage(error)}
        {plan ? ` Available on the ${label(plan)} plan.` : ""}
      </p>
      {locked && canChangePlan && (
        <Button asChild size="sm">
          <Link to="/admin/settings" hash="plan">
            See plans
          </Link>
        </Button>
      )}
      {retry && !locked && (
        <Button variant="outline" size="sm" onClick={retry}>
          Try again
        </Button>
      )}
    </Card>
  );
}

/** Shows a skeleton or an error until the data has arrived. */
export function Load<T>({
  query,
  rows,
  children,
}: {
  query: UseQueryResult<T>;
  rows?: number;
  children: (data: T) => ReactNode;
}) {
  if (query.isError) return <ErrorNote error={query.error} retry={() => void query.refetch()} />;
  if (query.data === undefined) return <Loading rows={rows} />;
  return <>{children(query.data)}</>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-muted-foreground">{children}</p>;
}
