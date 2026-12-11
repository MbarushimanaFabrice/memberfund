import { createFileRoute } from "@tanstack/react-router";
import { ReceiptActions } from "@/components/app/receipt";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { FormDialog, TextField } from "@/components/app/forms";
import { Pager } from "@/components/app/pager";
import { Empty, Load } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { api } from "@/lib/api/client";
import { useApi, useCurrency, useDebounced, useMoney, usePaged } from "@/lib/api/hooks";
import type { MySavings as Savings, SavingsTxn } from "@/lib/api/types";
import { download } from "@/lib/files";
import { formatDate, label, toMajor, toMinor } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { Download, Search } from "lucide-react";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export const Route = createFileRoute("/member/savings")({
  head: () =>
    pageHead("My Savings", "Track your cooperative savings balance, transactions, and goal."),
  component: MySavings,
});

const PERIODS = [
  ["month", "This Month"],
  ["3months", "Last 3 Months"],
  ["all", "All Time"],
  ["custom", "Custom"],
] as const;

function MySavings() {
  const money = useMoney();
  const [period, setPeriod] = useState<string>("all");
  const [range, setRange] = useState({ from: "", to: "" });
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const custom = period === "custom" ? range : { from: "", to: "" };
  const savings = useApi<Savings>("/me/savings", undefined, { staleTime: 30_000 });
  const txns = usePaged<SavingsTxn>("/me/savings/transactions", {
    period,
    ...custom,
    q: useDebounced(q.trim()),
    page,
    pageSize: 10,
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Load query={savings} rows={2}>
        {(s) => (
          <Card className="p-6">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">
              Current Balance
            </div>
            <div className="text-4xl font-display font-semibold tracking-display text-foreground mt-1 tabular-nums">
              {money(s.balance)}
            </div>
            <div className="h-20 mt-3">
              <ResponsiveContainer>
                <AreaChart data={s.trend}>
                  <defs>
                    <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="label" hide />
                  <Tooltip formatter={(v) => money(Number(v))} />
                  <Area
                    name="Balance"
                    type="monotone"
                    dataKey="balance"
                    stroke="var(--chart-1)"
                    fill="url(#gs)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>
        )}
      </Load>

      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map(([id, text]) => (
          <button
            key={id}
            aria-pressed={period === id}
            onClick={() => {
              setPeriod(id);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${period === id ? "bg-primary text-primary-foreground border-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}
          >
            {text}
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search notes"
            className="pl-9 w-56"
            placeholder="Search notes..."
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <Button variant="export" onClick={() => void download("/me/savings/statement.pdf", custom)}>
          <Download className="size-4" /> Statement
        </Button>
      </div>
      {period === "custom" && (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            type="date"
            aria-label="From date"
            className="w-auto"
            value={range.from}
            onChange={(e) => {
              setRange({ ...range, from: e.target.value });
              setPage(1);
            }}
          />
          <span className="text-sm text-muted-foreground">to</span>
          <Input
            type="date"
            aria-label="To date"
            className="w-auto"
            value={range.to}
            onChange={(e) => {
              setRange({ ...range, to: e.target.value });
              setPage(1);
            }}
          />
        </div>
      )}

      <Load query={txns}>
        {({ data, meta }) => (
          <div className="grid gap-3">
            {data.length === 0 && (
              <Card className="p-4">
                <Empty>No transactions match.</Empty>
              </Card>
            )}
            {data.map((t) => {
              const credit = t.direction > 0;
              return (
                <Card key={t.id} className="p-4 flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge>{t.status === "reversed" ? "reversed" : t.type}</StatusBadge>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(t.txnDate)} · {t.reference}
                      </span>
                    </div>
                    <div className="text-sm text-foreground">{t.note || label(t.type)}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      Balance: {money(t.balanceAfter)}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div
                      className={`font-mono font-medium ${credit ? "text-success" : "text-destructive"}`}
                    >
                      {credit ? "+" : "−"} {money(t.amount)}
                    </div>
                    {t.type !== "reversal" && (
                      <ReceiptActions transactionId={t.id} reference={t.reference} scope="me" />
                    )}
                  </div>
                </Card>
              );
            })}
            <Pager meta={meta} onPage={setPage} />
          </div>
        )}
      </Load>

      {savings.data && <Goal savings={savings.data} />}
    </div>
  );
}

function Goal({ savings }: { savings: Savings }) {
  const money = useMoney();
  const currency = useCurrency();
  const goal = savings.goal;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div>
          <div className="font-display font-semibold text-title tracking-title text-foreground">
            Savings Goal
          </div>
          <div className="text-xs text-muted-foreground">
            {goal
              ? `${money(savings.balance)} of ${money(goal.target)}`
              : "You haven't set a goal yet."}
          </div>
        </div>
        <div className="flex items-center gap-3">
          {goal && (
            <div className="text-sm font-semibold text-primary tabular-nums">{goal.pct}%</div>
          )}
          <FormDialog
            title="Savings goal"
            trigger={
              <Button size="sm" variant="outline">
                {goal ? "Change" : "Set goal"}
              </Button>
            }
            success="Goal saved"
            onSubmit={(data) =>
              api.put("/me/savings/goal", { target: toMinor(String(data.get("target")), currency) })
            }
          >
            <TextField
              label={`Target (${currency})`}
              name="target"
              type="number"
              min="1"
              step="any"
              required
              defaultValue={goal ? toMajor(goal.target, currency) : ""}
            />
          </FormDialog>
        </div>
      </div>
      {goal && <Progress value={Math.min(100, goal.pct)} />}
      {goal?.projectedDate && (
        <div className="text-xs text-muted-foreground mt-3">
          Projected achievement: {formatDate(goal.projectedDate)}
        </div>
      )}
    </Card>
  );
}
