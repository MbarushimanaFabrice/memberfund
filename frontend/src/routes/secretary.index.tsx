import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight, Wallet, TrendingUp, Users, Upload } from "lucide-react";
import { toast } from "sonner";
import { MemberPicker } from "@/components/app/member-picker";
import { ErrorNote, Load } from "@/components/app/states";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { api, errorMessage, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useApi, useCurrency, useMoney, usePaged, useRefresh, useToday } from "@/lib/api/hooks";
import type { MemberMatch, SavingsTxn, SecretaryDashboard as Figures } from "@/lib/api/types";
import { useCan, useSession } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { delta, toMinor } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/secretary/")({
  head: () =>
    pageHead("Secretary Dashboard", "Record savings and track today's cooperative transactions."),
  component: SecretaryDashboard,
});

const PERIODS = { week: "the last 7 days", month: "the last month", year: "this year" } as const;

function SecretaryDashboard() {
  const session = useSession();
  const can = useCan();
  const money = useMoney();
  const today = useToday();
  const [period, setPeriod] = useState<keyof typeof PERIODS>("week");
  const allowed = can("savings.record");
  const figures = useApi<Figures>("/coop/secretary/dashboard", { period }, { enabled: allowed });
  const todays = usePaged<SavingsTxn>(
    "/coop/savings/transactions",
    { date: "today", recordedBy: "me", pageSize: 100 },
    { enabled: can("savings.view") },
  );
  const f = figures.data;
  const pct = f?.contribution.pct ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${session.user.fullName.split(" ")[0]} 👋`}
        description={`Here's the latest update for ${PERIODS[period]}`}
      >
        <Select value={period} onValueChange={(v) => setPeriod(v as keyof typeof PERIODS)}>
          <SelectTrigger className="w-36 bg-card" aria-label="Period">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="week">Last Week</SelectItem>
            <SelectItem value="month">Last Month</SelectItem>
            <SelectItem value="year">This Year</SelectItem>
          </SelectContent>
        </Select>
        {can("reports.export") && (
          <Button
            variant="export"
            onClick={() =>
              runExport("/coop/transactions/export", { from: today, to: today, format: "pdf" })
            }
          >
            <Upload className="size-4" /> Export
          </Button>
        )}
      </PageHeader>

      {figures.isError && <ErrorNote error={figures.error} retry={() => void figures.refetch()} />}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard
          title="Today's Deposits"
          value={f ? money(f.todayDeposits.amount) : "…"}
          delta={f ? `${f.todayDeposits.count} txns` : undefined}
          caption="Recorded by you today"
          icon={Wallet}
          highlighted
        />
        <StatCard
          title="This Month's Deposits"
          value={f ? money(f.monthDeposits.amount) : "…"}
          delta={delta(f?.monthDeposits.deltaPct)}
          caption="vs last month across cooperative"
          icon={TrendingUp}
          miniBars
        />
        <StatCard
          title="Members Contributed"
          value={f ? `${f.contribution.contributed} / ${f.contribution.totalMembers}` : "…"}
          delta={f ? `${pct}%` : undefined}
          caption={`Participation in ${PERIODS[period]}`}
          icon={Users}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2">
          <Load query={todays}>
            {({ data }) => (
              <Card className="overflow-hidden">
                <DataTable title="Today's Transactions">
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left">Time</th>
                        <th className="text-left">Member</th>
                        <th className="text-left">Type</th>
                        <th className="text-right">Amount</th>
                        <th className="text-left">Ref</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((t) => (
                        <tr key={t.id}>
                          <td className="text-muted-foreground">
                            {new Date(t.createdAt).toLocaleTimeString("en-GB", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </td>
                          <td className="font-medium text-foreground">{t.member.fullName}</td>
                          <td>
                            <StatusBadge>{t.type}</StatusBadge>
                          </td>
                          <td
                            className={`text-right font-mono font-medium ${t.direction > 0 ? "text-success" : "text-destructive"}`}
                          >
                            {t.direction > 0 ? "+" : "−"} {money(t.amount)}
                          </td>
                          <td className="text-muted-foreground font-mono">{t.reference}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTable>
              </Card>
            )}
          </Load>
        </div>

        {allowed && <QuickRecord />}
      </div>

      <Card className="p-6">
        <div className="flex items-center justify-between gap-4 mb-3">
          <div>
            <div className="font-semibold text-title tracking-title text-foreground">
              Contribution Progress
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {f
                ? `${f.contribution.contributed} / ${f.contribution.totalMembers} members contributed`
                : "Loading…"}
            </div>
          </div>
          <span className="text-sm font-semibold text-primary tabular-nums">{pct}%</span>
        </div>
        <Progress value={pct} className="h-2.5 bg-muted" />
      </Card>
    </div>
  );
}

function QuickRecord() {
  const currency = useCurrency();
  const today = useToday();
  const refresh = useRefresh();
  const [type, setType] = useState<"deposit" | "withdrawal">("deposit");
  const [member, setMember] = useState<MemberMatch | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const amount = toMinor(String(data.get("amount")), currency);
    if (!member || !(amount > 0)) return void toast.error("Select a member and enter an amount");
    setPending(true);
    try {
      await api.post(
        "/coop/savings/transactions",
        {
          membershipId: member.id,
          type,
          amount,
          txnDate: data.get("date"),
          note: String(data.get("note")).trim() || undefined,
        },
        idempotent(key),
      );
      toast.success("Transaction recorded");
      form.reset();
      setMember(null);
      setKey(newIdempotencyKey());
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  const toggle = (value: typeof type) =>
    `py-2 px-3 rounded-lg text-xs font-medium flex items-center justify-center gap-1.5 transition-all ${
      type === value
        ? "bg-primary text-primary-foreground shadow-soft"
        : "text-body hover:text-foreground"
    }`;

  return (
    <Card className="p-6">
      <div className="font-semibold text-title tracking-title text-foreground mb-4">
        Quick Record
      </div>
      <form onSubmit={submit} className="space-y-3">
        <MemberPicker
          value={member}
          onChange={(m) => {
            setMember(m);
            setKey(newIdempotencyKey());
          }}
        />
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-muted p-1">
          <button
            type="button"
            aria-pressed={type === "deposit"}
            onClick={() => setType("deposit")}
            className={toggle("deposit")}
          >
            <ArrowDownLeft className="size-3.5" /> Deposit
          </button>
          <button
            type="button"
            aria-pressed={type === "withdrawal"}
            onClick={() => setType("withdrawal")}
            className={toggle("withdrawal")}
          >
            <ArrowUpRight className="size-3.5" /> Withdrawal
          </button>
        </div>
        <Input
          name="amount"
          aria-label="Amount"
          placeholder={`Amount (${currency})`}
          type="number"
          min="1"
          step="any"
          required
        />
        <Input
          key={today}
          name="date"
          aria-label="Date"
          type="date"
          required
          defaultValue={today}
          max={today}
        />
        <Input name="note" aria-label="Note" placeholder="Note (optional)" maxLength={500} />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Recording…" : "Record"}
        </Button>
      </form>
    </Card>
  );
}
