import { Area, AreaChart, Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "@/components/ui/card";
import { useApi, useMoney } from "@/lib/api/hooks";
import type {
  ActivityReport,
  DividendsReport,
  LoansReport,
  SavingsReport,
  SharesReport,
} from "@/lib/api/types";
import { formatDate, label } from "@/lib/format";
import { axisNumber, axisProps, barProps, change, gridProps, type Range } from "@/lib/reports";
import {
  ChartCard,
  ChartTooltip,
  RankedBars,
  ReportLoad,
  StatRow,
  StatTile,
  type Series,
} from "./report-kit";

const S1 = "var(--series-1)";
const S2 = "var(--series-2)";
const count = (n: number) => n.toLocaleString("en-US");
const pct = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : "0%";

/* ------------------------------------------------------------------ savings */

export function SavingsSection({ range }: { range: Range }) {
  const money = useMoney();
  const query = useApi<SavingsReport>("/coop/reports/savings", range);
  return (
    <ReportLoad query={query}>
      {(r) => {
        const flows: Series[] = [
          { key: "deposits", name: "Deposits", color: S1 },
          { key: "withdrawals", name: "Withdrawals", color: S2 },
        ];
        return (
          <div className="space-y-4">
            <StatRow>
              <StatTile
                label="Deposits"
                value={money(r.totals.deposits)}
                delta={change(r.totals.deposits, r.previous.deposits)}
                note={`From ${count(r.totals.savers)} ${r.totals.savers === 1 ? "member" : "members"}`}
              />
              <StatTile
                label="Withdrawals"
                value={money(r.totals.withdrawals)}
                delta={change(r.totals.withdrawals, r.previous.withdrawals)}
                upIsGood={false}
              />
              <StatTile
                label="Net saved"
                value={money(r.totals.net)}
                delta={change(r.totals.net, r.previous.net)}
              />
              <StatTile
                label="Savings balance"
                value={money(r.totals.closingBalance)}
                delta={change(r.totals.closingBalance, r.totals.openingBalance)}
                against="start of period"
                note={`${money(r.totals.openingBalance)} on the first day`}
              />
            </StatRow>
            <ChartCard
              title="Deposits and withdrawals"
              subtitle="Confirmed money in and out, by month"
              series={flows}
              table={{
                columns: ["Month", "Deposits", "Withdrawals", "Net"],
                rows: r.monthly.map((m) => [
                  m.label,
                  money(m.deposits),
                  money(m.withdrawals),
                  money(m.net),
                ]),
              }}
            >
              <BarChart data={r.monthly} barGap={2} accessibilityLayer>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={axisNumber} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <ChartTooltip {...p} format={money} />}
                />
                {flows.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} {...barProps} />
                ))}
              </BarChart>
            </ChartCard>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard
                title="Savings balance"
                subtitle="Total held for members at the end of each month"
                series={[{ key: "balance", name: "Balance", color: S1, kind: "line" }]}
                table={{
                  columns: ["Month", "Balance"],
                  rows: r.monthly.map((m) => [m.label, money(m.balance)]),
                }}
                height={260}
              >
                <AreaChart data={r.monthly} accessibilityLayer>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="label" {...axisProps} />
                  <YAxis {...axisProps} width={56} tickFormatter={axisNumber} />
                  <Tooltip
                    cursor={{ stroke: "var(--border)" }}
                    content={(p) => <ChartTooltip {...p} format={money} />}
                  />
                  <Area
                    dataKey="balance"
                    name="Balance"
                    stroke={S1}
                    strokeWidth={2}
                    fill={S1}
                    fillOpacity={0.1}
                    dot={false}
                    activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2 }}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ChartCard>
              <RankedBars
                title="Top savers"
                subtitle="Members who deposited the most in this period"
                rows={r.topSavers.map((t) => ({
                  label: t.member.fullName,
                  value: t.deposits,
                  detail: t.member.memberNumber,
                }))}
                format={money}
                empty="No deposits in this period."
              />
            </div>
          </div>
        );
      }}
    </ReportLoad>
  );
}

/* ------------------------------------------------------------------ loans */

export function LoansSection({ range }: { range: Range }) {
  const money = useMoney();
  const query = useApi<LoansReport>("/coop/reports/loans", range);
  return (
    <ReportLoad query={query}>
      {(r) => {
        const flows: Series[] = [
          { key: "disbursed", name: "Disbursed", color: S1 },
          { key: "repaid", name: "Repaid", color: S2 },
        ];
        return (
          <div className="space-y-4">
            <StatRow>
              <StatTile
                label="Disbursed"
                value={money(r.totals.disbursed)}
                delta={change(r.totals.disbursed, r.previous.disbursed)}
                note={`${count(r.totals.loans)} ${r.totals.loans === 1 ? "loan" : "loans"}`}
              />
              <StatTile
                label="Repaid"
                value={money(r.totals.repaid)}
                delta={change(r.totals.repaid, r.previous.repaid)}
              />
              <StatTile
                label="Outstanding today"
                value={money(r.portfolio.outstanding)}
                note={
                  r.portfolio.overdueAmount
                    ? `${money(r.portfolio.overdueAmount)} on ${r.portfolio.overdue} overdue ${r.portfolio.overdue === 1 ? "loan" : "loans"}`
                    : "Nothing overdue"
                }
              />
              <StatTile
                label="Repayment rate"
                value={`${r.portfolio.repaymentRate}%`}
                note="Of all money that has fallen due, the share paid"
              />
            </StatRow>
            <ChartCard
              title="Disbursed and repaid"
              subtitle="Loan money out and repayments in, by month"
              series={flows}
              table={{
                columns: ["Month", "Disbursed", "Repaid"],
                rows: r.monthly.map((m) => [m.label, money(m.disbursed), money(m.repaid)]),
              }}
            >
              <BarChart data={r.monthly} barGap={2} accessibilityLayer>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={axisNumber} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <ChartTooltip {...p} format={money} />}
                />
                {flows.map((s) => (
                  <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} {...barProps} />
                ))}
              </BarChart>
            </ChartCard>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <RankedBars
                title="Lending by purpose"
                subtitle="Money disbursed in this period"
                rows={r.byPurpose.map((p) => ({
                  label: label(p.purpose),
                  value: p.principal,
                  detail: `${p.count} ${p.count === 1 ? "loan" : "loans"}`,
                }))}
                format={money}
                empty="No loans disbursed in this period."
              />
              <RankedBars
                title="Loans by status"
                subtitle="Every loan today, whatever its date"
                rows={[...r.byStatus]
                  .sort((a, b) => b.count - a.count)
                  .map((s) => ({ label: label(s.status), value: s.count }))}
                format={(n) => `${count(n)} ${n === 1 ? "loan" : "loans"}`}
                empty="No loans yet."
              />
            </div>
          </div>
        );
      }}
    </ReportLoad>
  );
}

/* ------------------------------------------------------------------ shares */

export function SharesSection({ range }: { range: Range }) {
  const money = useMoney();
  const query = useApi<SharesReport>("/coop/reports/shares", range);
  return (
    <ReportLoad query={query}>
      {(r) => {
        const flows: Series[] = [
          { key: "bought", name: "Bought", color: S1 },
          { key: "redeemed", name: "Redeemed", color: S2 },
        ];
        return (
          <div className="space-y-4">
            <StatRow>
              <StatTile label="Shares held" value={count(r.totals.shares)} />
              <StatTile
                label="Share capital"
                value={money(r.totals.capital)}
                note={`${money(r.totals.price)} per share`}
              />
              <StatTile label="Shareholders" value={count(r.totals.holders)} />
              <StatTile
                label="Bought in this period"
                value={`${count(r.period.bought)} shares`}
                delta={change(r.period.bought, r.previous.bought)}
                note={r.period.redeemed ? `${count(r.period.redeemed)} redeemed` : undefined}
              />
            </StatRow>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard
                title="Shares bought and redeemed"
                subtitle="Number of shares, by month"
                series={flows}
                table={{
                  columns: ["Month", "Bought", "Redeemed"],
                  rows: r.monthly.map((m) => [m.label, count(m.bought), count(m.redeemed)]),
                }}
              >
                <BarChart data={r.monthly} barGap={2} accessibilityLayer>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="label" {...axisProps} />
                  <YAxis
                    {...axisProps}
                    width={40}
                    allowDecimals={false}
                    tickFormatter={axisNumber}
                  />
                  <Tooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={(p) => <ChartTooltip {...p} format={(n) => `${count(n)} shares`} />}
                  />
                  {flows.map((s) => (
                    <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} {...barProps} />
                  ))}
                </BarChart>
              </ChartCard>
              <RankedBars
                title="Top shareholders"
                subtitle="Shares held today"
                rows={r.topHolders.map((h) => ({ label: h.name, value: h.shares }))}
                format={(n) => `${count(n)} shares`}
                empty="No shares issued yet."
              />
            </div>
          </div>
        );
      }}
    </ReportLoad>
  );
}

/* ------------------------------------------------------------------ dividends */

export function DividendsSection({ range }: { range: Range }) {
  const money = useMoney();
  const query = useApi<DividendsReport>("/coop/reports/dividends", range);
  return (
    <ReportLoad query={query}>
      {(r) => (
        <div className="space-y-4">
          <StatRow>
            <StatTile label="Paid to members" value={money(r.totals.distributed)} />
            <StatTile label="Declarations" value={count(r.totals.declarations)} />
            <StatTile label="Members paid" value={count(r.totals.membersPaid)} />
            <StatTile
              label="Average per member"
              value={money(
                r.totals.membersPaid ? Math.round(r.totals.distributed / r.totals.membersPaid) : 0,
              )}
            />
          </StatRow>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ChartCard
              title="Dividend pool by declaration"
              subtitle="Declared in this period"
              series={[{ key: "totalPool", name: "Pool", color: S1 }]}
              table={{
                columns: ["Period", "Pool", "Per share", "Members", "Status"],
                rows: r.history.map((d) => [
                  d.periodLabel,
                  money(d.totalPool),
                  d.perShare === null ? "—" : money(d.perShare),
                  count(d.eligibleMembers),
                  label(d.status),
                ]),
              }}
            >
              <BarChart data={r.history} accessibilityLayer>
                <CartesianGrid {...gridProps} />
                <XAxis dataKey="periodLabel" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={axisNumber} />
                <Tooltip
                  cursor={{ fill: "var(--muted)" }}
                  content={(p) => <ChartTooltip {...p} format={money} />}
                />
                <Bar dataKey="totalPool" name="Pool" fill={S1} {...barProps} />
              </BarChart>
            </ChartCard>
            <RankedBars
              title="Dividends per member"
              subtitle="The 10 members paid the most in this period"
              rows={r.perMember
                .slice()
                .sort((a, b) => b.total - a.total)
                .slice(0, 10)
                .map((m) => ({ label: m.member.fullName, value: m.total }))}
              format={money}
              empty="No dividends paid in this period."
            />
          </div>
        </div>
      )}
    </ReportLoad>
  );
}

/* ------------------------------------------------------------------ member activity */

export function ActivitySection({ range }: { range: Range }) {
  const query = useApi<ActivityReport>("/coop/reports/member-activity", range);
  return (
    <ReportLoad query={query}>
      {(r) => {
        const people: Series[] = [
          { key: "contributors", name: "Members who deposited", color: S1 },
          { key: "newMembers", name: "New members", color: S2 },
        ];
        return (
          <div className="space-y-4">
            <StatRow>
              <StatTile
                label="Members"
                value={count(r.totals.members)}
                note={`${count(r.totals.active)} active`}
              />
              <StatTile
                label="Deposited at least once"
                value={count(r.totals.contributed)}
                note={`${pct(r.totals.contributed, r.totals.members)} of members`}
              />
              <StatTile
                label="Deposited every month"
                value={count(r.totals.regular)}
                note={`${pct(r.totals.regular, r.totals.members)} of members, over ${r.monthsInRange} ${r.monthsInRange === 1 ? "month" : "months"}`}
              />
              <StatTile label="New members" value={count(r.totals.newMembers)} />
            </StatRow>
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard
                title="Members taking part"
                subtitle="People, by month"
                series={people}
                table={{
                  columns: ["Month", "Members who deposited", "New members"],
                  rows: r.monthly.map((m) => [m.label, count(m.contributors), count(m.newMembers)]),
                }}
              >
                <BarChart data={r.monthly} barGap={2} accessibilityLayer>
                  <CartesianGrid {...gridProps} />
                  <XAxis dataKey="label" {...axisProps} />
                  <YAxis {...axisProps} width={40} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: "var(--muted)" }}
                    content={(p) => <ChartTooltip {...p} format={count} />}
                  />
                  {people.map((s) => (
                    <Bar key={s.key} dataKey={s.key} name={s.name} fill={s.color} {...barProps} />
                  ))}
                </BarChart>
              </ChartCard>
              <RankedBars
                title="How regularly members deposit"
                subtitle={`Share of the ${r.monthsInRange} ${r.monthsInRange === 1 ? "month" : "months"} in which each member deposited`}
                rows={r.regularity.map((b) => ({ label: b.label, value: b.members }))}
                format={(n) => `${count(n)} ${n === 1 ? "member" : "members"}`}
                empty="No members yet."
              />
            </div>
            <Card className="p-5 space-y-3">
              <div className="font-display font-semibold text-title tracking-title text-foreground">
                Contributions by member
              </div>
              <div className="max-h-96 overflow-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <th className="text-left">Member</th>
                      <th className="text-right">Months with a deposit</th>
                      <th className="text-right">Last deposit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.contributionFrequency
                      .slice()
                      .sort((a, b) => b.monthsContributed - a.monthsContributed)
                      .map((c) => (
                        <tr key={c.member.id}>
                          <td className="text-foreground">
                            {c.member.fullName}{" "}
                            <span className="text-muted-foreground">{c.member.memberNumber}</span>
                          </td>
                          <td className="text-right">
                            {c.monthsContributed} of {r.monthsInRange}
                          </td>
                          <td className="text-right text-muted-foreground">
                            {formatDate(c.lastContribution)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        );
      }}
    </ReportLoad>
  );
}
