import { createFileRoute, Link, type LinkProps } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Sparkles,
  Plus,
  FileText,
  MessageCircle,
  TrendingUp,
  TrendingDown,
  type LucideIcon,
} from "lucide-react";
import { Empty, Load } from "@/components/app/states";
import { useApi, useCoopSettings, useMoney } from "@/lib/api/hooks";
import type { MyDashboard } from "@/lib/api/types";
import { delta, formatDate, label } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { AreaChart, Area, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export const Route = createFileRoute("/member/")({
  head: () =>
    pageHead(
      "Member Dashboard",
      "View your savings balance, active loans, shares, and recent activity.",
    ),
  component: MemberHome,
});

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

function MemberHome() {
  const query = useApi<MyDashboard>("/me/dashboard", undefined, { staleTime: 60_000 });
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Load query={query} rows={5}>
        {(me) => <Home me={me} />}
      </Load>
    </div>
  );
}

function Home({ me }: { me: MyDashboard }) {
  const money = useMoney();
  const settings = useCoopSettings();
  const change = delta(me.savingsDeltaPct);
  const Trend = (me.savingsDeltaPct ?? 0) < 0 ? TrendingDown : TrendingUp;
  const contact = settings.data?.email
    ? `mailto:${settings.data.email}`
    : settings.data?.phone
      ? `tel:${settings.data.phone}`
      : null;
  const months = me.insight.consecutiveMonthsSaved;

  return (
    <>
      {/* Greeting / hero */}
      <Card className="stat-highlight bg-primary text-primary-foreground border-primary p-6 overflow-hidden relative">
        <div className="relative">
          <div className="text-sm text-primary-foreground/80">
            {greeting()}, {me.firstName} 👋
          </div>
          <div className="mt-3 text-xs uppercase tracking-wider text-primary-foreground/75">
            My Total Savings
          </div>
          <div className="mt-1 text-4xl md:text-5xl font-display font-semibold tracking-display text-primary-foreground tabular-nums">
            {money(me.totalSavings)}
          </div>
          {change && (
            <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-2.5 py-0.5 text-xs text-primary-foreground">
              <Trend className="size-3" /> {change} vs last month
            </div>
          )}
          <div className="mt-6 grid grid-cols-3 gap-4 border-t border-primary-foreground/15 pt-4">
            <Mini label="Loan Balance" value={money(me.loanBalance)} />
            <Mini label="Share Value" value={money(me.shareValue)} />
            <Mini label="Dividend" value={money(me.dividendEarned)} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Monthly Contribution" value={money(me.monthlyContribution)} />
        <StatCard label="Active Loan" value={money(me.loanBalance)} />
        <StatCard label="My Shares" value={`${me.shares} Shares`} />
        <StatCard
          label="Next Loan Payment"
          value={
            me.nextPayment
              ? `${formatDate(me.nextPayment.date)} · ${money(me.nextPayment.amount)}`
              : "None due"
          }
        />
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="font-display font-semibold text-title tracking-title text-foreground">
            Recent Transactions
          </div>
          <Link to="/member/savings" className="text-sm font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        {me.recentTransactions.length === 0 && <Empty>No transactions yet.</Empty>}
        <ul className="divide-y divide-border">
          {me.recentTransactions.slice(0, 5).map((t) => {
            const credit = t.direction > 0;
            return (
              <li key={t.id} className="flex items-center gap-3 py-3">
                <div
                  className={`size-9 rounded-full grid place-items-center ${credit ? "bg-success-soft text-success" : "bg-danger-soft text-destructive"}`}
                >
                  {credit ? (
                    <ArrowDownLeft className="size-4" />
                  ) : (
                    <ArrowUpRight className="size-4" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-row font-medium text-foreground">
                    {t.note || label(t.type)}
                  </div>
                  <div className="text-caption text-muted-foreground">{formatDate(t.txnDate)}</div>
                </div>
                <div
                  className={`text-row font-semibold font-mono text-right ${credit ? "text-success" : "text-destructive"}`}
                >
                  {credit ? "+" : "−"} {money(t.amount)}
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        <QuickAction icon={Plus} label="Request Loan" to="/member/loans" />
        <QuickAction icon={FileText} label="View Statement" to="/member/savings" />
        {contact ? (
          <a href={contact}>
            <ActionCard icon={MessageCircle} label="Contact" />
          </a>
        ) : (
          <div aria-disabled="true" className="opacity-50">
            <ActionCard icon={MessageCircle} label="Messaging (coming soon)" />
          </div>
        )}
      </div>

      <Card className="p-5 bg-secondary border-primary/15 relative overflow-hidden">
        <div className="relative flex items-start gap-3">
          <div className="size-10 rounded-xl bg-primary text-primary-foreground grid place-items-center shrink-0">
            <Sparkles className="size-5" />
          </div>
          <div className="flex-1">
            <div className="font-display font-semibold text-title tracking-title text-primary">
              Personal Insight
            </div>
            <div className="text-sm text-foreground mt-1">
              {months > 0
                ? `You've saved ${months} month${months === 1 ? "" : "s"} in a row. `
                : "Save this month to start a streak. "}
              {me.insight.eligibleLoanAmount > 0 && (
                <>
                  Your savings support a loan of up to{" "}
                  <span className="font-semibold text-primary">
                    {money(me.insight.eligibleLoanAmount)}
                  </span>
                  .
                </>
              )}
            </div>
            <Button asChild size="sm" className="mt-3">
              <Link to="/member/loans">View Loan Options</Link>
            </Button>
          </div>
        </div>
      </Card>

      <Card className="p-5">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-1">
          Savings Trend
        </div>
        <div className="h-32">
          <ResponsiveContainer>
            <AreaChart data={me.savingsTrend}>
              <defs>
                <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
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
                fill="url(#g)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-primary-foreground/75">{label}</div>
      <div className="text-sm font-semibold text-primary-foreground mt-0.5 tabular-nums">
        {value}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm md:text-base font-display font-semibold text-foreground mt-1">
        {value}
      </div>
    </Card>
  );
}

function ActionCard({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <Card className="p-4 hover:-translate-y-0.5 hover:shadow-card transition-all text-center">
      <span className="size-9 rounded-full bg-secondary text-primary grid place-items-center mx-auto">
        <Icon className="size-4" />
      </span>
      <div className="text-xs font-medium mt-2 text-foreground">{label}</div>
    </Card>
  );
}

function QuickAction({
  icon,
  label,
  to,
}: {
  icon: LucideIcon;
  label: string;
  to: LinkProps["to"];
}) {
  return (
    <Link to={to}>
      <ActionCard icon={icon} label={label} />
    </Link>
  );
}
