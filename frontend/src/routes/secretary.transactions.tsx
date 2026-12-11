import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ReceiptActions } from "@/components/app/receipt";
import { Load } from "@/components/app/states";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useMoney, usePaged } from "@/lib/api/hooks";
import type { FeedItem } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { Download } from "lucide-react";

export const Route = createFileRoute("/secretary/transactions")({
  head: () =>
    pageHead("All Transactions", "Read-only view of cooperative savings and loan transactions."),
  component: ViewTransactions,
});

function ViewTransactions() {
  const can = useCan();
  const money = useMoney();
  const [filters, setFilters] = useState({ from: "", to: "", kind: "" });
  const [page, setPage] = useState(1);
  const feed = usePaged<FeedItem>("/coop/transactions", { ...filters, page, pageSize: 10 });
  const set = (key: keyof typeof filters) => (e: { target: { value: string } }) => {
    setFilters({ ...filters, [key]: e.target.value });
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Transactions"
        description="Read-only view of cooperative transactions."
      >
        {can("reports.export") && (
          <Button
            variant="export"
            onClick={() =>
              runExport("/coop/transactions/export", {
                from: filters.from,
                to: filters.to,
                format: "pdf",
              })
            }
          >
            <Download className="size-4" /> Export PDF
          </Button>
        )}
      </PageHeader>

      <Card className="p-3 flex flex-wrap items-center gap-3">
        <Input
          type="date"
          aria-label="From date"
          className="w-auto"
          value={filters.from}
          onChange={set("from")}
        />
        <span className="text-muted-foreground text-sm">to</span>
        <Input
          type="date"
          aria-label="To date"
          className="w-auto"
          value={filters.to}
          onChange={set("to")}
        />
        <select
          aria-label="Kind"
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={filters.kind}
          onChange={set("kind")}
        >
          <option value="">All kinds</option>
          <option value="deposit">Deposit</option>
          <option value="withdrawal">Withdrawal</option>
          <option value="loan_disbursement">Loan</option>
          <option value="loan_repayment">Repayment</option>
          <option value="dividend">Dividend</option>
        </select>
      </Card>

      <Load query={feed}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Cooperative Transactions" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Date</th>
                    <th className="text-left">Member</th>
                    <th className="text-left">Type</th>
                    <th className="text-right">Amount</th>
                    <th className="text-left">By</th>
                    <th className="text-left">Status</th>
                    <th className="text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((t) => (
                    <tr key={`${t.kind}-${t.id}`}>
                      <td className="text-muted-foreground">{formatDate(t.date)}</td>
                      <td className="font-medium text-foreground">{t.member.fullName}</td>
                      <td>
                        <StatusBadge>{t.kind}</StatusBadge>
                      </td>
                      <td className="text-right font-mono font-medium text-foreground">
                        {money(t.amount)}
                      </td>
                      <td className="text-muted-foreground">{t.by}</td>
                      <td>
                        <StatusBadge>{t.status}</StatusBadge>
                      </td>
                      <td className="text-right">
                        {t.hasReceipt ? (
                          <ReceiptActions
                            transactionId={t.id}
                            reference={`${t.member.fullName}, ${formatDate(t.date)}`}
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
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
