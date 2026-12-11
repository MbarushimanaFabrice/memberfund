import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, errorMessage, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useApi, useCurrency, useMoney, usePaged, useRefresh } from "@/lib/api/hooks";
import type { Dividend, DividendPreview, ShareHolder } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { formatDate, label, toMinor } from "@/lib/format";

export const Route = createFileRoute("/admin/dividends")({
  head: () =>
    pageHead("Dividend Management", "Declare and distribute cooperative dividends to members."),
  component: DividendsPage,
});

function DividendsPage() {
  const can = useCan();
  const money = useMoney();
  const history = useApi<Dividend[]>("/coop/dividends");
  const processing = history.data?.some((d) => d.status !== "distributed" && d.status !== "failed");
  // Distribution runs in the background; check again until it finishes.
  useApi<Dividend[]>("/coop/dividends", undefined, { refetchInterval: processing ? 3000 : false });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dividend Management"
        description="Declare and distribute dividends to members."
      />

      {can("dividends.distribute") && <Declare />}

      <Load query={history}>
        {(rows) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Distribution History">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Period</th>
                    <th className="text-right">Total Pool</th>
                    <th className="text-right">Per Share</th>
                    <th className="text-left">Method</th>
                    <th className="text-left">Date</th>
                    <th className="text-left">By</th>
                    <th className="text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => (
                    <tr key={d.id}>
                      <td className="font-medium text-foreground">{d.periodLabel}</td>
                      <td className="text-right font-mono">{money(d.totalPool)}</td>
                      <td className="text-right font-mono">
                        {d.perShare === null ? "—" : money(d.perShare)}
                      </td>
                      <td>{label(d.method)}</td>
                      <td className="text-muted-foreground">{formatDate(d.distributedAt)}</td>
                      <td className="text-muted-foreground">{d.declaredBy.fullName}</td>
                      <td>
                        <StatusBadge>{d.status}</StatusBadge>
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

function Declare() {
  const money = useMoney();
  const currency = useCurrency();
  const refresh = useRefresh();
  const [period, setPeriod] = useState(`FY ${new Date().getFullYear()}`);
  const [total, setTotal] = useState("");
  const [method, setMethod] = useState("pro_rata_shares");
  const [payoutMode, setPayoutMode] = useState("savings_credit");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<DividendPreview | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [busy, setBusy] = useState(false);
  const holders = usePaged<ShareHolder>(
    "/coop/shares/holders",
    { pageSize: 100 },
    { enabled: method === "custom" },
  );

  const changed =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setPreview(null);
    };

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (error) {
      toast.error(errorMessage(error));
      setPreview(null);
    } finally {
      setBusy(false);
    }
  }

  const makePreview = () =>
    run(async () => {
      const customAmounts = Object.entries(custom)
        .filter(([, v]) => Number(v) > 0)
        .map(([membershipId, v]) => ({ membershipId, amount: toMinor(v, currency) }));
      setPreview(
        await api.post<DividendPreview>("/coop/dividends/preview", {
          periodLabel: period.trim(),
          totalPool: toMinor(total, currency),
          method,
          customAmounts: method === "custom" ? customAmounts : undefined,
        }),
      );
      setKey(newIdempotencyKey());
    });

  const distribute = () =>
    run(async () => {
      if (!preview) return;
      if (
        !window.confirm(
          `Distribute dividends for ${period} to ${preview.eligibleMembers} members? This can't be undone.`,
        )
      )
        return;
      await api.post(
        "/coop/dividends",
        { previewId: preview.previewId, payoutMode },
        idempotent(key),
      );
      toast.success("Distribution started");
      setPreview(null);
      setTotal("");
      await refresh();
    });

  const field = "h-9 w-full rounded-md border bg-background px-3 text-sm mt-1";
  return (
    <Card className="p-6">
      <div className="font-display font-semibold text-title tracking-title mb-4">
        Declare New Dividend
      </div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div>
          <Label htmlFor="period">Period</Label>
          <Input
            id="period"
            value={period}
            maxLength={40}
            onChange={(e) => changed(setPeriod)(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="total">Total Distributable ({currency})</Label>
          <Input
            id="total"
            type="number"
            min="1"
            step="any"
            value={total}
            onChange={(e) => changed(setTotal)(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="method">Distribution Method</Label>
          <select
            id="method"
            className={field}
            value={method}
            onChange={(e) => changed(setMethod)(e.target.value)}
          >
            <option value="pro_rata_shares">Pro-rata by shares</option>
            <option value="flat_per_member">Flat per member</option>
            <option value="custom">Custom amounts</option>
          </select>
        </div>
        <div>
          <Label htmlFor="payout">Payout</Label>
          <select
            id="payout"
            className={field}
            value={payoutMode}
            onChange={(e) => setPayoutMode(e.target.value)}
          >
            <option value="savings_credit">Credit to savings</option>
            <option value="external">Paid outside MemberFund</option>
          </select>
        </div>
      </div>

      {method === "custom" && (
        <div className="mt-4 max-h-64 overflow-y-auto space-y-2">
          {holders.data?.data.map((h) => (
            <div key={h.member.id} className="flex items-center gap-3 text-sm">
              <span className="flex-1">
                {h.member.fullName}{" "}
                <span className="text-muted-foreground">({h.shares} shares)</span>
              </span>
              <Input
                aria-label={`Amount for ${h.member.fullName}`}
                type="number"
                min="0"
                step="any"
                className="w-40"
                value={custom[h.member.id] ?? ""}
                onChange={(e) => changed(setCustom)({ ...custom, [h.member.id]: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}

      {preview && (
        <div className="mt-6">
          <div className="text-sm font-medium mb-2">
            Preview · {preview.eligibleMembers} members
            {preview.perShare === null ? "" : ` · ${money(preview.perShare)} / share`}
            {preview.remainder > 0 ? ` · ${money(preview.remainder)} left undistributed` : ""}
          </div>
          <div className="border rounded-lg overflow-auto max-h-80">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs text-muted-foreground">
                <tr>
                  <th className="text-left p-2">Member</th>
                  <th className="text-right">Shares</th>
                  <th className="text-right pr-3">Dividend</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.member.id} className="border-b last:border-0">
                    <td className="p-2">{r.member.fullName}</td>
                    <td className="text-right">{r.shares}</td>
                    <td className="text-right pr-3 font-mono">{money(r.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-4 flex gap-2">
        <Button
          variant={preview ? "outline" : "default"}
          disabled={busy || !total || period.trim().length < 2}
          onClick={() => void makePreview()}
        >
          Preview
        </Button>
        <Button disabled={busy || !preview} onClick={() => void distribute()}>
          Confirm &amp; Distribute
        </Button>
      </div>
    </Card>
  );
}
