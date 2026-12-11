import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Pager } from "@/components/app/pager";
import { CheckField, FormDialog, TextField, field } from "@/components/app/forms";
import { Empty, Load } from "@/components/app/states";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { useAction, useApi, usePaged } from "@/lib/api/hooks";
import type { Plan, PlanRequest } from "@/lib/api/types";
import { formatDate, formatMoney, toMajor, toMinor } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { featureLabel } from "@/lib/public";

export const Route = createFileRoute("/platform/plans")({
  head: () => pageHead("Plans", "Subscription plans offered to cooperatives."),
  component: PlansPage,
});

type FullPlan = Plan & { id: string; isActive: boolean };

function PlansPage() {
  const plans = useApi<FullPlan[]>("/platform/plans");
  return (
    <div className="space-y-5">
      <PageHeader title="Plans" description="Prices and limits offered to cooperatives." />
      <PlanRequests />
      <Load query={plans}>
        {(data) => (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.map((p) => (
              <Card key={p.id} className="p-5 flex flex-col gap-3">
                <div className="flex justify-between gap-3">
                  <span className="font-display font-semibold text-title tracking-title">
                    {p.name}
                  </span>
                  <StatusBadge>{p.isActive ? "active" : "inactive"}</StatusBadge>
                </div>
                <div className="text-2xl font-semibold">
                  {p.price === 0 ? "Free" : `${formatMoney(p.price, p.currency)} / month`}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.maxMembers ? `Up to ${p.maxMembers} members` : "Unlimited members"} ·{" "}
                  {p.trialDays} trial days
                </div>
                <ul className="text-sm list-disc pl-4 flex-1">
                  {p.features.map((f) => (
                    <li key={f}>{featureLabel(f)}</li>
                  ))}
                </ul>
                <EditPlan plan={p} />
              </Card>
            ))}
          </div>
        )}
      </Load>
    </div>
  );
}

function EditPlan({ plan }: { plan: FullPlan }) {
  return (
    <FormDialog
      title={`Edit ${plan.name}`}
      trigger={
        <Button variant="outline" size="sm">
          Edit
        </Button>
      }
      success="Plan saved"
      onSubmit={(data) => {
        const price = toMinor(String(data.get("price")), plan.currency);
        const max = field(data, "maxMembers");
        return api.patch(`/platform/plans/${plan.id}`, {
          name: field(data, "name"),
          price,
          period: price === 0 ? "free" : "monthly",
          maxMembers: max ? Number(max) : null,
          trialDays: Number(data.get("trialDays")),
          isActive: data.get("isActive") === "on",
        });
      }}
    >
      <TextField label="Name" name="name" required defaultValue={plan.name} />
      <TextField
        label={`Monthly price (${plan.currency})`}
        name="price"
        type="number"
        min="0"
        required
        defaultValue={toMajor(plan.price, plan.currency)}
      />
      <TextField
        label="Member limit (empty for none)"
        name="maxMembers"
        type="number"
        min="1"
        defaultValue={plan.maxMembers ?? ""}
      />
      <TextField
        label="Trial days"
        name="trialDays"
        type="number"
        min="0"
        max="365"
        required
        defaultValue={plan.trialDays}
      />
      <CheckField
        label="Offered to new cooperatives"
        name="isActive"
        defaultChecked={plan.isActive}
      />
    </FormDialog>
  );
}

function PlanRequests() {
  const [status, setStatus] = useState<"pending" | "">("pending");
  const [page, setPage] = useState(1);
  const list = usePaged<PlanRequest>("/platform/plan-requests", { status, page, pageSize: 10 });
  const approve = useAction((id: string) => api.post(`/platform/plan-requests/${id}/approve`), {
    success: "Plan changed",
  });
  const planPrice = (p: PlanRequest["to"]) =>
    p.price === 0 ? "Free" : `${formatMoney(p.price, p.currency)} / month`;

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="font-display font-semibold text-title tracking-title">
            Plan change requests
          </div>
          <p className="text-caption text-muted-foreground">
            Confirm payment with the cooperative, then approve. The plan changes at once and the
            cooperative is emailed.
          </p>
        </div>
        <select
          aria-label="Requests to show"
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as typeof status);
            setPage(1);
          }}
        >
          <option value="pending">Waiting</option>
          <option value="">All</option>
        </select>
      </div>
      <Load query={list}>
        {({ data, meta }) => (
          <div className="space-y-3">
            {data.length === 0 && (
              <Empty>{status === "pending" ? "No requests waiting." : "No requests yet."}</Empty>
            )}
            {data.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-border p-4 flex flex-wrap items-center gap-3"
              >
                <div className="flex-1 min-w-56 space-y-1">
                  <div className="font-semibold text-foreground">{r.cooperative.name}</div>
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span>{r.from.name}</span>
                    <ArrowRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="font-medium text-foreground">{r.to.name}</span>
                    <span className="text-caption text-muted-foreground">({planPrice(r.to)})</span>
                  </div>
                  <div className="text-caption text-muted-foreground">
                    By {r.requestedBy} on {formatDate(r.createdAt)}
                    {r.decidedBy && r.status !== "cancelled"
                      ? ` · ${r.status === "approved" ? "Approved" : "Declined"} by ${r.decidedBy}`
                      : ""}
                  </div>
                  {r.note && <p className="text-caption text-body">Note: {r.note}</p>}
                  {r.reason && <p className="text-caption text-destructive">Reason: {r.reason}</p>}
                </div>
                <StatusBadge>{r.status === "rejected" ? "declined" : r.status}</StatusBadge>
                {r.status === "pending" && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={approve.isPending}
                      onClick={() =>
                        window.confirm(
                          `Move ${r.cooperative.name} to ${r.to.name} now? Only approve once payment is confirmed.`,
                        ) && approve.mutate(r.id)
                      }
                    >
                      Approve
                    </Button>
                    <FormDialog
                      title={`Decline ${r.cooperative.name}'s request?`}
                      description="The cooperative's admin is emailed the reason."
                      trigger={
                        <Button size="sm" variant="destructive">
                          Decline
                        </Button>
                      }
                      destructive
                      submitLabel="Decline"
                      success="Request declined"
                      onSubmit={(data) =>
                        api.post(`/platform/plan-requests/${r.id}/reject`, {
                          reason: field(data, "reason"),
                        })
                      }
                    >
                      <TextField
                        label="Reason"
                        name="reason"
                        required
                        minLength={3}
                        maxLength={500}
                        placeholder="Payment not received"
                      />
                    </FormDialog>
                  </div>
                )}
              </div>
            ))}
            <Pager meta={meta} onPage={setPage} />
          </div>
        )}
      </Load>
    </Card>
  );
}
