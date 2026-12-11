import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Download, Filter, Wallet, ArrowDownLeft, ArrowUpRight, Users } from "lucide-react";
import { MemberPicker } from "@/components/app/member-picker";
import { RecordSavingDialog, TransactionActions } from "@/components/app/savings";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi, useMoney, usePaged } from "@/lib/api/hooks";
import type { MemberMatch, SavingsSummary, SavingsTxn } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/admin/savings")({
  head: () =>
    pageHead("Savings Management", "Track cooperative deposits, withdrawals, and balances."),
  component: SavingsPage,
});

function SavingsPage() {
  const can = useCan();
  const money = useMoney();
  const [member, setMember] = useState<MemberMatch | null>(null);
  const [filters, setFilters] = useState({ from: "", to: "", type: "" });
  const [page, setPage] = useState(1);
  const query = { ...filters, memberId: member?.id };
  const summary = useApi<SavingsSummary>("/coop/savings/summary", undefined, { staleTime: 60_000 });
  const txns = usePaged<SavingsTxn>("/coop/savings/transactions", { ...query, page, pageSize: 10 });
  const s = summary.data;
  const cards = [
    { l: "Total Pool", v: s && money(s.totalPool), icon: Wallet, highlighted: true },
    { l: "This Month's Deposits", v: s && money(s.monthDeposits), icon: ArrowDownLeft },
    { l: "This Month's Withdrawals", v: s && money(s.monthWithdrawals), icon: ArrowUpRight },
    {
      l: "Active Contributors",
      v: s && `${s.activeContributors} / ${s.totalMembers}`,
      icon: Users,
    },
  ];

  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setFilters({
      from: String(data.get("from")),
      to: String(data.get("to")),
      type: String(data.get("type")),
    });
    setPage(1);
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Savings Management" description="Track every deposit and withdrawal.">
        {can("reports.export") && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => runExport("/coop/savings/export", { ...query, format: "csv" })}
          >
            <Download className="size-4" /> Export
          </Button>
        )}
        {can("savings.record") && <RecordSavingDialog />}
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {cards.map((c) => (
          <StatCard
            key={c.l}
            title={c.l}
            value={c.v ?? "…"}
            icon={c.icon}
            highlighted={!!c.highlighted}
          />
        ))}
      </div>

      <Card className="p-3">
        <form onSubmit={apply} className="flex items-center gap-3 flex-wrap">
          <Input name="from" aria-label="From date" type="date" className="w-auto" />
          <span className="text-muted-foreground text-sm">to</span>
          <Input name="to" aria-label="To date" type="date" className="w-auto" />
          <select
            name="type"
            aria-label="Type"
            className="h-9 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All types</option>
            <option value="deposit">Deposit</option>
            <option value="withdrawal">Withdrawal</option>
            <option value="dividend_credit">Dividend</option>
            <option value="reversal">Reversal</option>
          </select>
          <Button type="submit" variant="outline" size="sm" className="ml-auto">
            <Filter className="h-4 w-4" /> Apply
          </Button>
        </form>
        <div className="mt-3 max-w-md">
          <MemberPicker
            value={member}
            onChange={(m) => {
              setMember(m);
              setPage(1);
            }}
          />
        </div>
      </Card>

      <Load query={txns}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Savings Transactions" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Member</th>
                    <th className="text-left">Reference</th>
                    <th className="text-left">Type</th>
                    <th className="text-right">Amount</th>
                    <th className="text-left">Date</th>
                    <th className="text-left">By</th>
                    <th className="text-left">Note</th>
                    <th className="text-right">Balance After</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((t) => (
                    <tr key={t.id}>
                      <td className="font-medium text-foreground">{t.member.fullName}</td>
                      <td className="font-mono text-xs text-muted-foreground">{t.reference}</td>
                      <td>
                        <StatusBadge>{t.status === "reversed" ? "reversed" : t.type}</StatusBadge>
                      </td>
                      <td className="text-right font-mono font-medium text-foreground">
                        {t.direction < 0 ? "−" : ""}
                        {money(t.amount)}
                      </td>
                      <td className="text-muted-foreground">{formatDate(t.txnDate)}</td>
                      <td className="text-muted-foreground">{t.recordedBy.fullName}</td>
                      <td className="text-muted-foreground">{t.note || "—"}</td>
                      <td className="text-right font-mono">{money(t.balanceAfter)}</td>
                      <td>
                        <TransactionActions txn={t} />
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
