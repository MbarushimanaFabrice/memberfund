import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Download, PieChart, Coins, Wallet } from "lucide-react";
import { FormDialog, TextField } from "@/components/app/forms";
import { RejectDialog } from "@/components/app/loan-actions";
import { MemberPicker } from "@/components/app/member-picker";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { DataTable } from "@/components/dashboard/DataTable";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api, ApiError, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useAction, useApi, useCurrency, useMoney, usePaged, useToday } from "@/lib/api/hooks";
import type { MemberMatch, PurchaseRequest, ShareHolder, SharesSummary } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { download } from "@/lib/files";
import { formatDate, toMajor, toMinor } from "@/lib/format";

export const Route = createFileRoute("/admin/shares")({
  head: () =>
    pageHead("Shares Management", "Issue, allocate, and track cooperative share capital."),
  component: SharesPage,
});

function SharesPage() {
  const can = useCan();
  const money = useMoney();
  const [page, setPage] = useState(1);
  const summary = useApi<SharesSummary>("/coop/shares/summary", undefined, { staleTime: 60_000 });
  const holders = usePaged<ShareHolder>("/coop/shares/holders", { page, pageSize: 10 });
  const s = summary.data;

  return (
    <div className="space-y-5">
      <PageHeader title="Shares Management" description="Issue, allocate and track share capital.">
        {can("settings.manage") && s && <PriceDialog price={s.pricePerShare} />}
        {can("shares.manage") && s && <AllocateDialog price={s.pricePerShare} />}
      </PageHeader>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Total Shares Issued"
          value={s?.totalShares ?? "…"}
          caption={s && `${s.shareholders} shareholders`}
          icon={PieChart}
          highlighted
        />
        <StatCard title="Price Per Share" value={s ? money(s.pricePerShare) : "…"} icon={Coins} />
        <StatCard
          title="Total Share Capital"
          value={s ? money(s.totalCapital) : "…"}
          icon={Wallet}
        />
      </div>

      {can("shares.manage") && <PurchaseRequests />}

      <Load query={holders}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Shareholders" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Member</th>
                    <th className="text-right">Shares</th>
                    <th className="text-right">Value</th>
                    <th className="text-left">Last Purchase</th>
                    <th className="text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((h) => (
                    <tr key={h.member.id}>
                      <td className="font-medium text-foreground">{h.member.fullName}</td>
                      <td className="text-right">{h.shares}</td>
                      <td className="text-right font-mono">{money(h.value)}</td>
                      <td className="text-muted-foreground">{formatDate(h.lastPurchase)}</td>
                      <td className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            void download(`/coop/members/${h.member.id}/share-certificate.pdf`)
                          }
                        >
                          <Download className="size-3.5" /> Certificate
                        </Button>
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

function PurchaseRequests() {
  const money = useMoney();
  const query = usePaged<PurchaseRequest>("/coop/shares/purchase-requests", {
    status: "pending",
    pageSize: 50,
  });
  const approve = useAction(
    (id: string) => api.post(`/coop/shares/purchase-requests/${id}/approve`),
    { success: "Purchase approved" },
  );
  const rows = query.data?.data ?? [];
  if (rows.length === 0) return null;
  return (
    <Card className="p-5 space-y-3">
      <div className="font-semibold text-sm">
        Purchase requests waiting ({query.data?.meta.total})
      </div>
      {rows.map((r) => (
        <div
          key={r.id}
          className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm"
        >
          <div className="flex-1 min-w-48">
            <div className="font-medium text-foreground">{r.member?.fullName}</div>
            <div className="text-xs text-muted-foreground">
              {r.shares} shares{r.pricePerShare ? ` · ${money(r.shares * r.pricePerShare)}` : ""} ·{" "}
              {formatDate(r.createdAt)}
            </div>
          </div>
          <Button size="sm" disabled={approve.isPending} onClick={() => approve.mutate(r.id)}>
            Approve
          </Button>
          <RejectDialog
            title="Reject this request?"
            path={`/coop/shares/purchase-requests/${r.id}/reject`}
          />
        </div>
      ))}
    </Card>
  );
}

function PriceDialog({ price }: { price: number }) {
  const currency = useCurrency();
  return (
    <FormDialog
      title="Share price"
      description="Applies to new purchases and allocations."
      trigger={<Button variant="outline">Change price</Button>}
      success="Share price updated"
      onSubmit={(data) =>
        api.put("/coop/shares/price", {
          pricePerShare: toMinor(String(data.get("price")), currency),
        })
      }
    >
      <TextField
        label={`Price per share (${currency})`}
        name="price"
        type="number"
        min="1"
        step="any"
        required
        defaultValue={toMajor(price, currency)}
      />
    </FormDialog>
  );
}

function AllocateDialog({ price }: { price: number }) {
  const money = useMoney();
  const today = useToday();
  const [member, setMember] = useState<MemberMatch | null>(null);
  const [count, setCount] = useState("");
  const [key, setKey] = useState(newIdempotencyKey);
  return (
    <FormDialog
      title="Allocate Shares"
      trigger={
        <Button>
          <Plus className="size-4" /> Allocate Shares
        </Button>
      }
      submitLabel="Allocate"
      success="Shares allocated"
      onOpenChange={(open) => {
        if (!open) return;
        setMember(null);
        setCount("");
        setKey(newIdempotencyKey());
      }}
      onSubmit={(data) => {
        if (!member) throw new ApiError(400, "FORM", "Choose a member first.");
        return api.post(
          "/coop/shares/allocations",
          { membershipId: member.id, shares: Number(count), txnDate: data.get("date") },
          idempotent(key),
        );
      }}
    >
      <div>
        <div className="text-sm font-medium mb-1">Member</div>
        <MemberPicker value={member} onChange={setMember} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <TextField
          label="Number of Shares"
          type="number"
          min="1"
          step="1"
          required
          value={count}
          onChange={(e) => setCount(e.target.value)}
        />
        <TextField label="Date" name="date" type="date" required defaultValue={today} max={today} />
      </div>
      <p className="text-sm text-muted-foreground">
        Price per share {money(price)} · Total {money(price * (Number(count) || 0))}
      </p>
    </FormDialog>
  );
}
