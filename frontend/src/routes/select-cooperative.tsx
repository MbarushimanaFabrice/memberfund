import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Building2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loading } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { AuthLayout } from "@/components/site/AuthLayout";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api/client";
import { useAction, useApi } from "@/lib/api/hooks";
import type { CoopSettings, Membership, MyJoinRequest, Session } from "@/lib/api/types";
import { homeFor, logout, refreshSession, switchCooperative, useAuth } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/select-cooperative")({
  head: () =>
    pageHead("Your cooperatives", "Choose a cooperative or check the status of your requests."),
  component: SelectPage,
});

function SelectPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (auth.status === "anonymous")
      void navigate({ to: "/login", search: { redirect: "/select-cooperative" }, replace: true });
  }, [auth.status, navigate]);

  if (auth.status !== "authenticated")
    return (
      <AuthLayout title="Your cooperatives">
        <Loading />
      </AuthLayout>
    );
  return <Choices session={auth.session} />;
}

function Choices({ session }: { session: Session }) {
  const navigate = useNavigate();
  const requests = useApi<MyJoinRequest[]>("/me/join-requests");
  const cancel = useAction((id: string) => api.del(`/me/join-requests/${id}`), {
    success: "Request cancelled",
  });
  const [busy, setBusy] = useState("");

  async function open(membership: Membership) {
    setBusy(membership.id);
    try {
      const next = await switchCooperative(membership.id);
      await navigate({ to: homeFor(next) });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  }

  async function checkAgain() {
    await refreshSession();
    await requests.refetch();
  }

  const current = session.activeMembership;
  const waiting = requests.data?.filter((r) => r.status !== "approved") ?? [];

  return (
    <AuthLayout title="Your cooperatives" subtitle={`Signed in as ${session.user.email}`}>
      <div className="space-y-3">
        {session.memberships.length === 0 && waiting.length === 0 && !requests.isLoading && (
          <p className="text-sm text-muted-foreground">
            You don't belong to a cooperative yet. Ask yours for an invite link, or register a new
            one.
          </p>
        )}
        {session.memberships.map((m) => {
          const status = m.cooperative.status;
          const usable = m.status === "active" && (status === "active" || status === "deactivated");
          return (
            <div key={m.id} className="rounded-2xl border border-border p-4">
              <div className="flex items-center gap-3">
                <Building2 className="size-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{m.cooperative.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {m.role.name} · {m.memberNumber}
                  </p>
                </div>
                <StatusBadge>{m.status === "active" ? status : m.status}</StatusBadge>
                {usable && (
                  <Button size="sm" disabled={busy !== ""} onClick={() => void open(m)}>
                    Open <ArrowRight className="size-4" />
                  </Button>
                )}
              </div>
              {status === "pending" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Waiting for approval by the platform team. We'll email you.
                </p>
              )}
              {status === "suspended" && (
                <p className="mt-3 text-sm text-muted-foreground">
                  This cooperative is suspended. Contact support for details.
                </p>
              )}
              {status === "rejected" && current?.id === m.id && (
                <Rejected admin={m.role.systemKey === "admin"} />
              )}
              {status === "rejected" && current?.id !== m.id && (
                <Button variant="link" className="px-0" onClick={() => void open(m)}>
                  View details
                </Button>
              )}
            </div>
          );
        })}

        {waiting.length > 0 && <h2 className="pt-4 font-semibold">Requests to join</h2>}
        {waiting.map((r) => (
          <div key={r.id} className="rounded-2xl border border-border p-4 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{r.cooperative.name}</p>
              <p className="text-xs text-muted-foreground">
                Sent {formatDate(r.createdAt)}
                {r.rejectionReason ? ` · ${r.rejectionReason}` : ""}
              </p>
            </div>
            <StatusBadge>{r.status}</StatusBadge>
            {r.status === "pending" && (
              <Button
                variant="outline"
                size="sm"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(r.id)}
              >
                Cancel
              </Button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="outline" onClick={() => void checkAgain()}>
          Check again
        </Button>
        {session.user.isPlatformAdmin && (
          <Button asChild variant="outline">
            <Link to="/platform">Platform portal</Link>
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={async () => {
            await logout();
            await navigate({ to: "/login" });
          }}
        >
          Log out
        </Button>
      </div>
    </AuthLayout>
  );
}

function Rejected({ admin }: { admin: boolean }) {
  const settings = useApi<CoopSettings>("/coop/settings");
  const resubmit = useAction(
    async () => {
      await api.post("/coop/resubmit");
      await refreshSession();
    },
    { success: "Resubmitted for approval" },
  );
  return (
    <div className="mt-3 space-y-3">
      <p className="text-sm text-destructive">
        Registration was not approved
        {settings.data?.rejectionReason ? `: ${settings.data.rejectionReason}` : "."}
      </p>
      {admin && (
        <Button size="sm" disabled={resubmit.isPending} onClick={() => resubmit.mutate()}>
          Submit again
        </Button>
      )}
    </div>
  );
}
