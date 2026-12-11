import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Building2, Clock, Users, Wallet } from "lucide-react";
import { FormDialog, SelectField, field } from "@/components/app/forms";
import { RejectDialog } from "@/components/app/loan-actions";
import { Load } from "@/components/app/states";
import { DataTable } from "@/components/dashboard/DataTable";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { useAction, useApi, useDebounced, usePaged } from "@/lib/api/hooks";
import type { Plan, PlatformCoop, PlatformStats } from "@/lib/api/types";
import { formatDate, formatMoney, label } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/platform/")({
  head: () => pageHead("Platform", "Approve and manage cooperatives."),
  component: Cooperatives,
});

function Cooperatives() {
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const stats = useApi<PlatformStats>("/platform/stats");
  const list = usePaged<PlatformCoop>("/platform/cooperatives", {
    status,
    q: useDebounced(q.trim()),
    page,
    pageSize: 10,
  });
  const change = useAction(
    ({ id, action }: { id: string; action: "approve" | "reactivate" }) =>
      api.post(`/platform/cooperatives/${id}/${action}`),
    { success: "Cooperative updated" },
  );
  const s = stats.data;

  return (
    <div className="space-y-5">
      <PageHeader title="Cooperatives" description="Approve registrations and manage workspaces." />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Waiting for approval"
          value={s?.cooperatives.pending ?? "…"}
          icon={Clock}
          highlighted
        />
        <StatCard
          title="Active cooperatives"
          value={s?.cooperatives.active ?? "…"}
          caption={s && `${s.cooperatives.suspended} suspended`}
          icon={Building2}
        />
        <StatCard
          title="Members"
          value={s?.members ?? "…"}
          caption={s && `${s.users} user accounts`}
          icon={Users}
        />
        <StatCard
          title="Total savings"
          value={s ? formatMoney(s.totalSavings) : "…"}
          icon={Wallet}
        />
      </div>
      <Card className="p-3 flex flex-wrap gap-3">
        <Input
          aria-label="Search cooperatives"
          placeholder="Search by name…"
          className="max-w-sm"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Status"
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All status</option>
          {["pending", "active", "rejected", "suspended", "deactivated"].map((v) => (
            <option key={v} value={v}>
              {label(v)}
            </option>
          ))}
        </select>
      </Card>
      <Load query={list}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Cooperatives" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Name</th>
                    <th className="text-left">Founder</th>
                    <th className="text-right">Members</th>
                    <th className="text-left">Plan</th>
                    <th className="text-left">Registered</th>
                    <th className="text-left">Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((c) => (
                    <tr key={c.id}>
                      <td
                        className="font-medium text-foreground"
                        title={[c.registrationNumber, c.location].filter(Boolean).join(" · ")}
                      >
                        {c.name}
                      </td>
                      <td>{c.founder?.fullName ?? "—"}</td>
                      <td className="text-right">
                        <Link
                          to="/platform/users"
                          search={{ cooperativeId: c.id }}
                          className="font-medium text-primary hover:underline"
                          title={`Show users in ${c.name}`}
                        >
                          {c.memberCount}
                        </Link>
                      </td>
                      <td>{label(c.planCode)}</td>
                      <td className="text-muted-foreground">{formatDate(c.createdAt)}</td>
                      <td>
                        <StatusBadge>{c.status}</StatusBadge>
                      </td>
                      <td className="text-right">
                        <div className="flex justify-end gap-1.5">
                          {(c.status === "pending" || c.status === "suspended") && (
                            <Button
                              size="sm"
                              disabled={change.isPending}
                              onClick={() =>
                                change.mutate({
                                  id: c.id,
                                  action: c.status === "pending" ? "approve" : "reactivate",
                                })
                              }
                            >
                              {c.status === "pending" ? "Approve" : "Reactivate"}
                            </Button>
                          )}
                          {c.status === "pending" && (
                            <RejectDialog
                              title={`Reject ${c.name}?`}
                              path={`/platform/cooperatives/${c.id}/reject`}
                            />
                          )}
                          {c.status === "active" && (
                            <RejectDialog
                              title={`Suspend ${c.name}?`}
                              path={`/platform/cooperatives/${c.id}/suspend`}
                              trigger={
                                <Button size="sm" variant="outline">
                                  Suspend
                                </Button>
                              }
                            />
                          )}
                          <PlanDialog coop={c} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTable>
          </Card>
        )}
      </Load>
    </div>
  );
}

function PlanDialog({ coop }: { coop: PlatformCoop }) {
  const [open, setOpen] = useState(false);
  const plans = useApi<Plan[]>("/platform/plans", undefined, { enabled: open });
  return (
    <FormDialog
      title={`Plan for ${coop.name}`}
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button size="sm" variant="ghost">
          Plan
        </Button>
      }
      success="Plan changed"
      onSubmit={(data) =>
        api.patch(`/platform/cooperatives/${coop.id}/plan`, { planCode: field(data, "planCode") })
      }
    >
      <SelectField
        key={plans.data?.length}
        label="Plan"
        name="planCode"
        defaultValue={coop.planCode}
      >
        {plans.data?.map((p) => (
          <option key={p.code} value={p.code}>
            {p.name}
          </option>
        ))}
      </SelectField>
    </FormDialog>
  );
}
