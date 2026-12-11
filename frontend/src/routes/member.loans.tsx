import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Progress } from "@/components/ui/progress";
import { Load } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { api, errorMessage } from "@/lib/api/client";
import {
  useAction,
  useApi,
  useCurrency,
  useDebounced,
  useMoney,
  useRefresh,
} from "@/lib/api/hooks";
import type { Eligibility, MyLoans as Loans } from "@/lib/api/types";
import { download } from "@/lib/files";
import { formatDate, label, toMajor, toMinor } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { toast } from "sonner";

export const Route = createFileRoute("/member/loans")({
  head: () =>
    pageHead(
      "My Loans",
      "View your active cooperative loan, repayment schedule, or apply for a loan.",
    ),
  component: MyLoans,
});

function MyLoans() {
  const query = useApi<Loans>("/me/loans");
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Load query={query} rows={4}>
        {(loans) => <Content loans={loans} />}
      </Load>
    </div>
  );
}

function Content({ loans }: { loans: Loans }) {
  const money = useMoney();
  const { active, pendingApplication: waiting, history } = loans;
  const [tab, setTab] = useState<"summary" | "apply">(active ? "summary" : "apply");
  const cancel = useAction((id: string) => api.del(`/me/loans/applications/${id}`), {
    success: "Application cancelled",
  });
  const button = (value: typeof tab) =>
    `px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === value ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground border border-border hover:text-foreground"}`;

  return (
    <>
      {active && (
        <div className="flex gap-2">
          <button onClick={() => setTab("summary")} className={button("summary")}>
            My Loan
          </button>
          <button onClick={() => setTab("apply")} className={button("apply")}>
            Apply
          </button>
        </div>
      )}

      {waiting && (
        <Card className="p-5 flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-48">
            <div className="font-semibold text-title tracking-title text-foreground">
              Application {waiting.reference}
            </div>
            <div className="text-sm text-muted-foreground">
              {money(waiting.amountRequested)} · {label(waiting.purpose)} · {waiting.termMonths}{" "}
              months
            </div>
          </div>
          <StatusBadge>{waiting.status}</StatusBadge>
          <Button
            variant="outline"
            size="sm"
            disabled={cancel.isPending}
            onClick={() => window.confirm("Cancel this application?") && cancel.mutate(waiting.id)}
          >
            Cancel
          </Button>
        </Card>
      )}

      {tab === "summary" && active && (
        <>
          <Card className="stat-highlight p-6 bg-primary text-primary-foreground border-primary">
            <div className="flex justify-between gap-3">
              <div className="text-xs uppercase tracking-wider text-primary-foreground/75">
                Active Loan · {active.reference}
              </div>
              {active.status === "overdue" && (
                <span className="rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs">
                  Overdue
                </span>
              )}
            </div>
            <div className="text-3xl font-display font-semibold tracking-display mt-1 tabular-nums">
              {money(active.outstanding)}
            </div>
            <div className="text-xs text-primary-foreground/75 mt-1">
              Remaining of {money(active.totalPayable)} · borrowed {money(active.principal)}
            </div>
            <Progress
              value={active.paidPercent}
              className="mt-4 bg-primary-foreground/20 [&>*]:bg-primary-foreground"
            />
            <div className="grid grid-cols-3 gap-4 mt-5 border-t border-primary-foreground/15 pt-4">
              <div>
                <div className="text-xs uppercase text-primary-foreground/75">Monthly</div>
                <div className="text-sm font-semibold">{money(active.monthlyPayment)}</div>
              </div>
              <div>
                <div className="text-xs uppercase text-primary-foreground/75">Rate</div>
                <div className="text-sm font-semibold">{active.annualRate}%</div>
              </div>
              <div>
                <div className="text-xs uppercase text-primary-foreground/75">Next Due</div>
                <div className="text-sm font-semibold">{formatDate(active.nextDueDate)}</div>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              className="mt-5"
              onClick={() => void download(`/me/documents/loan-agreement/${active.id}.pdf`)}
            >
              Loan agreement
            </Button>
          </Card>

          <Card className="p-5">
            <div className="font-display font-semibold text-title tracking-title text-foreground mb-3">
              Repayment Schedule
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Month</th>
                    <th className="text-left">Due</th>
                    <th className="text-right">Amount</th>
                    <th className="text-left pl-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {active.schedule.map((s) => (
                    <tr key={s.seq}>
                      <td className="text-foreground">M{s.seq}</td>
                      <td className="text-foreground">{formatDate(s.dueDate)}</td>
                      <td className="text-right font-mono text-foreground">{money(s.amountDue)}</td>
                      <td className="pl-3">
                        <StatusBadge>{s.status}</StatusBadge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {tab === "apply" && <Apply />}

      {history.length > 0 && (
        <Card className="p-5">
          <div className="font-display font-semibold text-title tracking-title text-foreground mb-3">
            Loan History
          </div>
          {history.map((l) => (
            <div
              key={l.id}
              className="flex flex-wrap items-center gap-3 border-t border-border py-2 text-sm"
            >
              <span className="flex-1">
                {l.reference} · {money(l.principal ?? l.amountRequested)} ·{" "}
                {formatDate(l.appliedAt)}
                {l.rejectionReason ? ` · ${l.rejectionReason}` : ""}
              </span>
              <StatusBadge>{l.status}</StatusBadge>
            </div>
          ))}
        </Card>
      )}
    </>
  );
}

function Apply() {
  const query = useApi<Eligibility>("/me/loans/eligibility");
  return <Load query={query}>{(e) => <ApplyForm eligibility={e} />}</Load>;
}

type Estimate = { monthlyPayment: number; totalPayment: number };

function ApplyForm({ eligibility: e }: { eligibility: Eligibility }) {
  const money = useMoney();
  const currency = useCurrency();
  const refresh = useRefresh();
  const max = Math.floor(toMajor(e.maxAmount, currency));
  const [amount, setAmount] = useState(() => Math.min(500000, max));
  const [term, setTerm] = useState(e.allowedTerms[0] ?? 12);
  const [pending, setPending] = useState(false);
  const minor = useDebounced(toMinor(amount || 0, currency), 400);
  const estimate = useCalculation(minor, term, e.eligible);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    try {
      await api.post("/me/loans/applications", {
        amount: toMinor(amount, currency),
        purpose: data.get("purpose"),
        purposeNote: String(data.get("note")).trim() || undefined,
        termMonths: term,
      });
      toast.success("Loan application submitted for review");
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="font-display font-semibold text-title tracking-title text-foreground mb-1">
        Loan Eligibility
      </div>
      <div className="text-sm text-muted-foreground mb-4">
        Based on your savings, you can borrow up to{" "}
        <span className="text-primary font-semibold">{money(e.maxAmount)}</span>.
      </div>

      {!e.eligible && (
        <ul
          role="status"
          className="rounded-xl bg-warning-soft text-warning text-sm p-3 list-disc pl-7"
        >
          {e.reasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {e.eligible && e.guarantorRequired && (
        <p role="status" className="rounded-xl bg-info-soft text-info text-sm p-3">
          Your cooperative requires a guarantor. Ask your loan officer to submit the application
          with you; online guarantor selection is coming soon.
        </p>
      )}

      {e.eligible && !e.guarantorRequired && (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <Label htmlFor="amount" className="text-foreground">
              Amount Requested
            </Label>
            <div className="mt-3 text-2xl font-display text-foreground">
              {money(toMinor(amount || 0, currency))}
            </div>
            <Slider
              aria-label="Amount"
              value={[amount]}
              max={max}
              step={max > 100000 ? 10000 : 1}
              onValueChange={(v) => setAmount(v[0] ?? 0)}
              className="mt-3"
            />
            <Input
              id="amount"
              type="number"
              min="1"
              max={max}
              required
              value={amount || ""}
              onChange={(ev) => setAmount(Number(ev.target.value))}
              className="mt-3"
            />
          </div>
          <div>
            <Label htmlFor="purpose" className="text-foreground">
              Purpose
            </Label>
            <select
              id="purpose"
              name="purpose"
              className="mt-2 w-full border border-input bg-card rounded-xl h-10 px-3 text-sm text-foreground"
            >
              {e.purposes.map((p) => (
                <option key={p} value={p}>
                  {label(p)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="text-sm font-medium text-foreground">Preferred Term</div>
            <div className="grid grid-cols-4 gap-2 mt-2">
              {e.allowedTerms.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={term === t}
                  onClick={() => setTerm(t)}
                  className={`p-2 rounded-xl border text-sm transition-colors ${term === t ? "border-primary bg-secondary text-primary font-semibold" : "border-border hover:border-primary text-foreground"}`}
                >
                  {t} mo
                </button>
              ))}
            </div>
          </div>
          <div>
            <Label htmlFor="note" className="text-foreground">
              Note (optional)
            </Label>
            <Input id="note" name="note" maxLength={500} className="mt-2" />
          </div>
          <p className="text-sm text-muted-foreground">
            {e.annualRate}% per year, {label(e.interestType).toLowerCase()}.
            {estimate && (
              <>
                {" "}
                About <strong className="text-foreground">
                  {money(estimate.monthlyPayment)}
                </strong>{" "}
                a month, {money(estimate.totalPayment)} in total.
              </>
            )}
          </p>
          <Button
            type="submit"
            className="w-full"
            disabled={pending || amount <= 0 || amount > max}
          >
            {pending ? "Submitting…" : "Submit Application"}
          </Button>
        </form>
      )}
    </Card>
  );
}

/** The server's figures, so the preview matches what approval would produce. */
function useCalculation(amount: number, termMonths: number, enabled: boolean) {
  return useQuery({
    queryKey: ["loan-estimate", amount, termMonths],
    queryFn: () => api.post<Estimate>("/coop/loans/calculate", { amount, termMonths }),
    enabled: enabled && amount > 0,
  }).data;
}
