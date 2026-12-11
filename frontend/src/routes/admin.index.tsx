import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Users,
  Plus,
  Wallet,
  Check,
  Gift,
  Landmark,
  TrendingUp,
  BarChart3,
  PieChart as PieIcon,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart as RPie,
  Pie,
  Cell,
  CartesianGrid,
  LabelList,
} from "recharts";
import { CalendarCard } from "@/components/app/calendar-card";
import { Empty, ErrorNote, Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useApi, useMoney } from "@/lib/api/hooks";
import type { FeedItem, Insights, Overview as Figures, Slice, TrendPoint } from "@/lib/api/types";
import { useCan, useSession } from "@/lib/auth/session";
import { delta, formatDate } from "@/lib/format";
import { runExport } from "@/lib/files";

export const Route = createFileRoute("/admin/")({
  head: () =>
    pageHead(
      "Admin Overview",
      "Snapshot of your cooperative's savings, loans, and member activity.",
    ),
  component: Overview,
});
const TIER_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const PERIODS = { week: "the last 7 days", month: "the last month", year: "this year" } as const;

function Overview() {
  const [period, setPeriod] = useState<keyof typeof PERIODS>("week");
  const [chartMode, setChartMode] = useState<"bar" | "pie">("bar");
  const session = useSession();
  const can = useCan();
  const money = useMoney();
  const allowed = can("reports.view");
  const figures = useApi<Figures>(
    "/coop/dashboard/overview",
    { period },
    { enabled: allowed, staleTime: 60_000 },
  );
  const trend = useApi<TrendPoint[]>(
    "/coop/dashboard/savings-trend",
    { months: 12 },
    { enabled: allowed, staleTime: 60_000 },
  );
  const tiers = useApi<Slice[]>("/coop/dashboard/savings-tiers", undefined, {
    enabled: allowed,
    staleTime: 60_000,
  });
  const insights = useApi<Insights>("/coop/dashboard/insights", undefined, {
    enabled: allowed,
    staleTime: 60_000,
  });
  const recent = useApi<FeedItem[]>(
    "/coop/dashboard/recent-transactions",
    { limit: 10 },
    { enabled: can("savings.view"), staleTime: 60_000 },
  );
  const monthlySavings = (trend.data ?? []).map((p) => ({
    m: p.label,
    v: Math.round(p.deposits / 1000),
  }));
  const tierData = tiers.data ?? [];
  const d = figures.data;
  const waiting = d ? undefined : "…";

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
            onClick={() => runExport("/coop/dashboard/export", { period, format: "pdf" })}
          >
            <Upload className="size-4" /> Export
          </Button>
        )}
      </PageHeader>

      {!allowed && (
        <Card className="p-5 text-sm text-muted-foreground">
          Your role doesn't include reports. Use the menu to open the areas you work with.
        </Card>
      )}
      {figures.isError && <ErrorNote error={figures.error} retry={() => void figures.refetch()} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          title="Total Savings"
          value={waiting ?? money(d?.totalSavings.value)}
          delta={delta(d?.totalSavings.deltaPct)}
          caption="Across all member accounts"
          icon={Wallet}
          highlighted
        />
        <StatCard
          title="Total Members"
          value={waiting ?? d?.totalMembers.value ?? 0}
          delta={d?.totalMembers.newThisPeriod ? `+${d.totalMembers.newThisPeriod}` : undefined}
          caption="Change counts new members in this period"
          icon={Users}
          miniBars
        />
        <StatCard
          title="Active Loans"
          value={waiting ?? money(d?.activeLoans.outstanding)}
          delta={delta(d?.activeLoans.deltaPct)}
          caption={`${d?.activeLoans.repaymentProgressPct ?? 0}% repayment progress`}
          icon={Landmark}
        />
        <StatCard
          title="Monthly Contributions"
          value={waiting ?? money(d?.monthlyContributions.value)}
          delta={delta(d?.monthlyContributions.deltaPct)}
          caption={`Collected this month from ${d?.monthlyContributions.contributors ?? 0} members`}
          icon={TrendingUp}
        />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="p-5 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <span className="grid place-items-center size-8 rounded-lg bg-secondary text-primary">
                <BarChart3 className="size-4" />
              </span>
              <div>
                <div className="font-semibold text-title tracking-title text-foreground">
                  Monthly Savings Trend
                </div>
                <div className="text-xs text-muted-foreground">
                  Deposits, last 12 months · thousands
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-primary" /> Savings
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-accent" /> Current
                </span>
              </div>
              <div className="inline-flex rounded-xl border border-border p-0.5 bg-muted/50">
                <button
                  type="button"
                  onClick={() => setChartMode("bar")}
                  aria-label="Bar chart view"
                  className={`p-1.5 rounded-lg transition-colors ${chartMode === "bar" ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
                >
                  <BarChart3 className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode("pie")}
                  aria-label="Pie chart view"
                  className={`p-1.5 rounded-lg transition-colors ${chartMode === "pie" ? "bg-card text-primary shadow-soft" : "text-muted-foreground"}`}
                >
                  <PieIcon className="size-3.5" />
                </button>
              </div>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer>
              {chartMode === "bar" ? (
                <BarChart
                  data={monthlySavings}
                  margin={{ top: 18, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="m" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} />
                  <Tooltip cursor={{ fill: "var(--muted)" }} />
                  <Bar dataKey="v" radius={[8, 8, 0, 0]}>
                    {monthlySavings.map((entry, idx) => (
                      <Cell
                        key={entry.m}
                        fill={
                          idx === monthlySavings.length - 1
                            ? "var(--primary-hover)"
                            : "var(--chart-1)"
                        }
                      />
                    ))}
                    <LabelList
                      dataKey="v"
                      position="top"
                      fontSize={10}
                      fill="var(--muted-foreground)"
                    />
                  </Bar>
                </BarChart>
              ) : (
                <RPie>
                  <Pie
                    data={monthlySavings.slice(-5)}
                    dataKey="v"
                    nameKey="m"
                    innerRadius={52}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {monthlySavings.slice(-5).map((entry, idx) => (
                      <Cell key={entry.m} fill={TIER_COLORS[idx % TIER_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RPie>
              )}
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2.5 mb-4">
            <span className="grid place-items-center size-8 rounded-lg bg-secondary text-primary">
              <PieIcon className="size-4" />
            </span>
            <div>
              <div className="font-semibold text-title tracking-title text-foreground">
                Savings by Member Tier
              </div>
              <div className="text-xs text-muted-foreground">Top contributors vs. rest</div>
            </div>
          </div>
          <div className="h-48">
            <ResponsiveContainer>
              <RPie>
                <Pie
                  data={tierData}
                  dataKey="value"
                  innerRadius={48}
                  outerRadius={76}
                  paddingAngle={2}
                >
                  {tierData.map((d, i) => (
                    <Cell key={d.name} fill={TIER_COLORS[i]} />
                  ))}
                </Pie>
                <Tooltip />
              </RPie>
            </ResponsiveContainer>
          </div>
          {tiers.data?.length === 0 && <Empty>No savings recorded yet.</Empty>}
          <div className="space-y-2 text-xs mt-2">
            {tierData.map((d, i) => (
              <div key={d.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-body">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ background: TIER_COLORS[i] }}
                  />
                  {d.name}
                </div>
                <span className="font-medium text-foreground tabular-nums">{money(d.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <CalendarCard />
        <div className="flex flex-col gap-5">
          <Card className="p-5 bg-secondary border-primary/15">
            <div className="flex items-start gap-3">
              <span className="grid place-items-center size-9 rounded-xl bg-primary text-primary-foreground shrink-0">
                <Sparkles className="size-4" />
              </span>
              <div>
                <div className="text-xs font-semibold text-primary">Smart Insight</div>
                <p className="mt-1.5 text-sm leading-relaxed text-foreground">
                  {insights.data ? (
                    <InsightText data={insights.data} />
                  ) : insights.isError ? (
                    "Insights aren't available."
                  ) : (
                    "Looking at your records…"
                  )}
                </p>
              </div>
            </div>
          </Card>
          <div className="grid grid-cols-2 gap-3 flex-1">
            {[
              { label: "Add Member", icon: Users, to: "/admin/members", perm: "members.add" },
              {
                label: "Record Saving",
                icon: Wallet,
                to: "/admin/savings",
                perm: "savings.record",
              },
              { label: "Approve Loan", icon: Check, to: "/admin/loans", perm: "loans.approve" },
              {
                label: "Distribute Dividends",
                icon: Gift,
                to: "/admin/dividends",
                perm: "dividends.distribute",
              },
            ]
              .filter((a) => can(a.perm))
              .map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="group rounded-2xl border border-border bg-card p-4 shadow-soft hover:-translate-y-0.5 hover:shadow-card transition-all duration-200 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid place-items-center size-9 rounded-full bg-secondary text-primary">
                      <a.icon className="size-4" />
                    </span>
                    <Plus className="size-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">{a.label}</span>
                </Link>
              ))}
          </div>
        </div>
      </div>

      {can("savings.view") && (
        <Load query={recent}>
          {(rows) => (
            <Card className="overflow-hidden">
              <DataTable title="Recent Transactions">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="text-left">Member</th>
                      <th className="text-left">Type</th>
                      <th className="text-right">Amount</th>
                      <th className="text-left">Date</th>
                      <th className="text-left">By</th>
                      <th className="text-left">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((t) => (
                      <tr key={`${t.kind}-${t.id}`}>
                        <td className="font-medium text-foreground">{t.member.fullName}</td>
                        <td>
                          <StatusBadge>{t.kind}</StatusBadge>
                        </td>
                        <td className="text-right font-mono font-medium text-foreground">
                          {money(t.amount)}
                        </td>
                        <td className="text-muted-foreground">{formatDate(t.date)}</td>
                        <td className="text-muted-foreground">{t.by}</td>
                        <td>
                          <StatusBadge>{t.status}</StatusBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTable>
            </Card>
          )}
        </Load>
      )}
    </div>
  );
}

function InsightText({ data }: { data: Insights }) {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  const worst = Math.max(0, ...data.overdueLoans.map((l) => l.daysOverdue));
  return (
    <>
      {data.membersNotContributedThisMonth > 0
        ? `${plural(data.membersNotContributedThisMonth, "member")} haven't contributed this month. `
        : "Every member has contributed this month. "}
      {data.overdueLoans.length > 0 && (
        <>
          {plural(data.overdueLoans.length, "loan")} overdue, the oldest by{" "}
          <span className="text-warning font-semibold">{plural(worst, "day")}</span>.{" "}
        </>
      )}
      {data.nextDividendEvent && (
        <>
          Dividend distribution is due in{" "}
          <span className="text-primary font-semibold">
            {plural(data.nextDividendEvent.daysAway, "day")}
          </span>
          .{" "}
        </>
      )}
      {data.pendingLoanApplications > 0 &&
        `${plural(data.pendingLoanApplications, "loan application")} waiting. `}
      {data.pendingJoinRequests > 0 &&
        `${plural(data.pendingJoinRequests, "join request")} waiting.`}
    </>
  );
}
