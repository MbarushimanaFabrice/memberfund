import { Copy, Link2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { RejectDialog } from "@/components/app/loan-actions";
import { RoleOptions, useRoles } from "@/components/app/member-dialogs";
import { Pager } from "@/components/app/pager";
import { Empty, Load } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { useAction, useApi, usePaged } from "@/lib/api/hooks";
import type { InviteLink, JoinRequest } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";

export const useJoinRequestCount = () => {
  const can = useCan();
  return useApi<{ count: number }>("/coop/join-requests/count", undefined, {
    enabled: can("members.add"),
    refetchInterval: 60_000,
  }).data?.count;
};

export function JoinRequests() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("pending");
  const query = usePaged<JoinRequest>("/coop/join-requests", { status, page, pageSize: 10 });
  return (
    <div className="space-y-3">
      <select
        aria-label="Request status"
        className="h-9 rounded-md border bg-background px-3 text-sm"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select>
      <Load query={query}>
        {({ data, meta }) => (
          <>
            {data.length === 0 && (
              <Card className="p-4">
                <Empty>No {status} requests. Share an invite link to receive some.</Empty>
              </Card>
            )}
            {data.map((r) => (
              <Card key={r.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-56">
                  <div className="font-medium text-foreground">{r.fullName}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.email} {r.emailVerified ? "(verified)" : "(not verified)"}
                    {r.phone ? ` · ${r.phone}` : ""}
                    {r.nationalId ? ` · ID ${r.nationalId}` : ""}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Sent {formatDate(r.createdAt)}
                    {r.inviteLink.label ? ` via “${r.inviteLink.label}”` : ""}
                  </div>
                  {r.message && <p className="text-sm mt-1">{r.message}</p>}
                  {r.rejectionReason && (
                    <p className="text-xs text-destructive mt-1">{r.rejectionReason}</p>
                  )}
                </div>
                <StatusBadge>{r.status}</StatusBadge>
                {r.status === "pending" && (
                  <>
                    <ApproveRequestDialog request={r} />
                    <RejectDialog
                      title={`Reject ${r.fullName}?`}
                      path={`/coop/join-requests/${r.id}/reject`}
                    />
                  </>
                )}
              </Card>
            ))}
            <Pager meta={meta} onPage={setPage} />
          </>
        )}
      </Load>
    </div>
  );
}

function ApproveRequestDialog({ request }: { request: JoinRequest }) {
  const can = useCan();
  const roles = useRoles(can("members.view"));
  return (
    <FormDialog
      title={`Approve ${request.fullName}`}
      trigger={<Button size="sm">Approve</Button>}
      submitLabel="Approve"
      success="Member approved"
      onSubmit={(data) =>
        api.post(`/coop/join-requests/${request.id}/approve`, {
          roleId: field(data, "roleId"),
          memberNumber: field(data, "memberNumber"),
          initialShares: Number(data.get("initialShares") || 0),
        })
      }
    >
      <SelectField label="Role" name="roleId">
        <option value="">Use the link's default</option>
        <RoleOptions roles={roles.data} />
      </SelectField>
      <TextField label="Member ID" name="memberNumber" placeholder="Auto" />
      {can("shares.manage") && (
        <TextField
          label="Initial shares"
          name="initialShares"
          type="number"
          min="0"
          defaultValue={0}
        />
      )}
    </FormDialog>
  );
}

export function InviteLinks() {
  const can = useCan();
  const roles = useRoles(can("members.view"));
  const links = useApi<InviteLink[]>("/coop/invite-links");
  const revoke = useAction((id: string) => api.post(`/coop/invite-links/${id}/revoke`), {
    success: "Link revoked",
  });

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch {
      toast.error("Copy failed. Select the link and copy it.");
    }
  }

  return (
    <div className="space-y-3">
      <FormDialog
        title="New invite link"
        description="Anyone with the link can ask to join. You approve each request."
        trigger={
          <Button size="sm">
            <Link2 className="size-4" /> New invite link
          </Button>
        }
        submitLabel="Create link"
        success="Invite link created"
        onSubmit={(data) => {
          const days = Number(data.get("days") || 30);
          const maxUses = field(data, "maxUses");
          return api.post("/coop/invite-links", {
            label: field(data, "label"),
            expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
            maxUses: maxUses ? Number(maxUses) : undefined,
            defaultRoleId: field(data, "roleId"),
          });
        }}
      >
        <TextField
          label="Label (optional)"
          name="label"
          placeholder="General assembly"
          maxLength={80}
        />
        <TextField
          label="Valid for (days)"
          name="days"
          type="number"
          min="1"
          max="365"
          defaultValue={30}
        />
        <TextField label="Maximum uses (optional)" name="maxUses" type="number" min="1" />
        <SelectField label="Default role" name="roleId">
          <option value="">Member</option>
          <RoleOptions roles={roles.data?.filter((r) => r.systemKey !== "member")} />
        </SelectField>
      </FormDialog>
      <Load query={links}>
        {(data) => (
          <>
            {data.length === 0 && (
              <Card className="p-4">
                <Empty>No invite links yet.</Empty>
              </Card>
            )}
            {data.map((l) => (
              <Card key={l.id} className="p-4 flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-56">
                  <div className="font-medium text-foreground">{l.label ?? "Invite link"}</div>
                  <div className="text-xs font-mono text-muted-foreground break-all">{l.url}</div>
                  <div className="text-xs text-muted-foreground">
                    Used {l.useCount}
                    {l.maxUses ? ` of ${l.maxUses}` : ""} · Expires {formatDate(l.expiresAt)}
                  </div>
                </div>
                <StatusBadge>{l.status}</StatusBadge>
                {l.status === "active" && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => void copy(l.url)}>
                      <Copy className="size-4" /> Copy
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={revoke.isPending}
                      onClick={() => revoke.mutate(l.id)}
                    >
                      Revoke
                    </Button>
                  </>
                )}
              </Card>
            ))}
          </>
        )}
      </Load>
    </div>
  );
}
