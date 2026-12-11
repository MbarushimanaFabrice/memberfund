import { ArrowDown, ArrowUp, Check, Clock, CreditCard } from "lucide-react";
import { useId } from "react";
import { FormDialog, field } from "@/components/app/forms";
import { Load } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { useAction, useApi } from "@/lib/api/hooks";
import type { FullPlan, PlanOverview } from "@/lib/api/types";
import { formatDate, formatMoney } from "@/lib/format";
import { featureLabel } from "@/lib/public";
import { cn } from "@/lib/utils";

const price = (p: FullPlan) =>
  p.price === 0 ? "Free" : `${formatMoney(p.price, p.currency)} / month`;
const limit = (p: FullPlan) =>
  p.maxMembers ? `Up to ${p.maxMembers} members` : "Unlimited members";

/** Settings: the current plan, the others on offer, and asking the platform team to switch. */
export function PlanSection() {
  const overview = useApi<PlanOverview>("/coop/settings/plan");
  return (
    <Card id="plan" className="p-6 space-y-5 scroll-mt-32">
      <div className="flex items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-secondary text-primary">
          <CreditCard className="size-4" aria-hidden="true" />
        </div>
        <div>
          <div className="font-display font-semibold text-title tracking-title">Plan</div>
          <p className="text-caption text-muted-foreground">
            Changing plan is a request: the MemberFund team confirms payment, then switches you.
          </p>
        </div>
      </div>
      <Load query={overview}>{(data) => <PlanBody data={data} />}</Load>
    </Card>
  );
}

function PlanBody({ data }: { data: PlanOverview }) {
  const { current, members, pending, lastDecision } = data;
  const cancel = useAction((id: string) => api.post(`/coop/settings/plan-requests/${id}/cancel`), {
    success: "Request cancelled",
  });
  const others = data.plans.filter((p) => p.id !== current.id);
  const usage = current.maxMembers ? Math.min(100, (members / current.maxMembers) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-border p-4 space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-caption text-muted-foreground">Current plan</div>
            <div className="text-title font-semibold tracking-title text-foreground">
              {current.name}
            </div>
          </div>
          <div className="text-sm font-semibold text-foreground">{price(current)}</div>
        </div>
        <div>
          <div className="flex justify-between text-caption text-muted-foreground mb-1">
            <span>
              {members} {members === 1 ? "member" : "members"}
              {current.maxMembers ? ` of ${current.maxMembers}` : ""}
            </span>
            <span>{limit(current)}</span>
          </div>
          {current.maxMembers && (
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className={cn("h-full rounded-full", usage >= 90 ? "bg-warning" : "bg-primary")}
                style={{ width: `${usage}%` }}
              />
            </div>
          )}
        </div>
        {current.trialEndsAt && (
          <p className="text-caption text-warning">Trial ends {formatDate(current.trialEndsAt)}.</p>
        )}
      </div>

      {pending && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4"
        >
          <Clock className="size-4 shrink-0 text-warning" aria-hidden="true" />
          <div className="flex-1 min-w-48 text-sm">
            <span className="font-semibold text-foreground">
              Waiting for approval: move to {pending.to.name}
            </span>
            <span className="block text-caption text-muted-foreground">
              Requested by {pending.requestedBy} on {formatDate(pending.createdAt)}. The MemberFund
              team will contact you about payment.
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={cancel.isPending}
            onClick={() => window.confirm("Cancel this plan request?") && cancel.mutate(pending.id)}
          >
            Cancel request
          </Button>
        </div>
      )}

      {!pending && lastDecision?.status === "rejected" && (
        <p role="status" className="rounded-xl bg-danger-soft p-4 text-sm text-destructive">
          Your request to move to {lastDecision.to.name} was declined
          {lastDecision.reason ? `: ${lastDecision.reason}` : "."}
        </p>
      )}

      {others.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {others.map((p) => (
            <PlanCard
              key={p.id}
              plan={p}
              current={current}
              members={members}
              disabled={pending !== null}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({
  plan,
  current,
  members,
  disabled,
}: {
  plan: FullPlan;
  current: FullPlan;
  members: number;
  disabled: boolean;
}) {
  const upgrade = plan.sortOrder > current.sortOrder;
  const tooSmall = plan.maxMembers !== null && members > plan.maxMembers;
  const gains = plan.features.filter((f) => !current.features.includes(f));
  return (
    <div className="rounded-xl border border-border p-4 flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-foreground">{plan.name}</span>
        <span className="text-sm text-foreground">{price(plan)}</span>
      </div>
      <p className="text-caption text-muted-foreground">{limit(plan)}</p>
      <div className="flex-1 space-y-1">
        {upgrade && gains.length > 0 && (
          <p className="text-xs uppercase tracking-wider text-muted-foreground">Adds</p>
        )}
        <ul className="space-y-1 text-caption">
          {(upgrade && gains.length > 0 ? gains : plan.features).slice(0, 6).map((f) => (
            <li key={f} className="flex items-center gap-2">
              <Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              {featureLabel(f)}
            </li>
          ))}
        </ul>
      </div>
      {tooSmall ? (
        <p className="text-caption text-destructive">
          Not available: you have {members} members, this plan allows {plan.maxMembers}.
        </p>
      ) : (
        <RequestPlan plan={plan} upgrade={upgrade} disabled={disabled} />
      )}
    </div>
  );
}

function RequestPlan({
  plan,
  upgrade,
  disabled,
}: {
  plan: FullPlan;
  upgrade: boolean;
  disabled: boolean;
}) {
  const noteId = useId();
  const Icon = upgrade ? ArrowUp : ArrowDown;
  return (
    <FormDialog
      title={`${upgrade ? "Upgrade" : "Switch"} to ${plan.name}?`}
      description={`${price(plan)} · ${limit(plan)}. The MemberFund team reviews your request and contacts you about payment. Your plan changes once they approve it.`}
      trigger={
        <Button variant={upgrade ? "default" : "outline"} size="sm" disabled={disabled}>
          <Icon className="size-4" /> {upgrade ? "Request upgrade" : "Request change"}
        </Button>
      }
      submitLabel="Send request"
      success="Request sent to the MemberFund team"
      onSubmit={(data) =>
        api.post("/coop/settings/plan-requests", {
          planCode: plan.code,
          note: field(data, "note"),
        })
      }
    >
      <div>
        <Label htmlFor={noteId}>Note for the MemberFund team (optional)</Label>
        <Textarea
          id={noteId}
          name="note"
          maxLength={500}
          rows={3}
          className="mt-1"
          placeholder="For example: how you will pay, or who to call."
        />
      </div>
    </FormDialog>
  );
}
