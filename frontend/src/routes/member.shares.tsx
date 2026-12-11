import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { FormDialog, TextField } from "@/components/app/forms";
import { Empty, Load } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { api, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useApi, useMoney } from "@/lib/api/hooks";
import type { MyDividend, MyShares as Shares } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/member/shares")({
  head: () =>
    pageHead("My Shares", "View your cooperative shares, dividend history, and return calculator."),
  component: MyShares,
});

function MyShares() {
  const shares = useApi<Shares>("/me/shares");
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Load query={shares} rows={4}>
        {(s) => <Content shares={s} />}
      </Load>
    </div>
  );
}

function Content({ shares }: { shares: Shares }) {
  const money = useMoney();
  const dividends = useApi<MyDividend[]>("/me/dividends");
  const [n, setN] = useState(Math.max(1, shares.shares));
  const [rate, setRate] = useState(12);
  const earn = Math.round(n * shares.pricePerShare * (rate / 100));

  return (
    <>
      <Card className="stat-highlight p-6 bg-primary text-primary-foreground border-primary">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Figure label="Number of Shares" value={shares.shares} />
          <Figure label="Price Per Share" value={money(shares.pricePerShare)} />
          <Figure label="Total Value" value={money(shares.totalValue)} />
          <Figure label="Dividend Earned" value={money(shares.dividendEarned)} />
        </div>
        <BuyDialog price={shares.pricePerShare} />
      </Card>

      {shares.pendingRequests.length > 0 && (
        <Card className="p-5">
          <div className="font-display font-semibold text-title tracking-title text-foreground mb-2">
            Waiting for approval
          </div>
          {shares.pendingRequests.map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between border-t border-border py-2 text-sm"
            >
              <span>
                {r.shares} shares · requested {formatDate(r.createdAt)}
              </span>
              <StatusBadge>{r.status}</StatusBadge>
            </div>
          ))}
        </Card>
      )}

      <Card className="p-5 overflow-x-auto">
        <div className="font-display font-semibold text-title tracking-title text-foreground mb-3">
          Purchase History
        </div>
        {shares.purchases.length === 0 && <Empty>No shares bought yet.</Empty>}
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="text-left">Date</th>
              <th className="text-right">Shares</th>
              <th className="text-right">Price</th>
              <th className="text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {shares.purchases.map((p, i) => (
              <tr key={i}>
                <td className="text-foreground">{formatDate(p.date)}</td>
                <td className="text-right text-foreground">{p.shares}</td>
                <td className="text-right font-mono text-foreground">{money(p.price)}</td>
                <td className="text-right font-mono text-foreground">{money(p.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="p-5 overflow-x-auto">
        <div className="font-display font-semibold text-title tracking-title text-foreground mb-3">
          Dividend History
        </div>
        <Load query={dividends} rows={2}>
          {(rows) =>
            rows.length === 0 ? (
              <Empty>No dividends yet.</Empty>
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Period</th>
                    <th className="text-right">Shares</th>
                    <th className="text-right">Per Share</th>
                    <th className="text-right">Total</th>
                    <th className="text-left pl-3">Paid On</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d, i) => (
                    <tr key={i}>
                      <td className="text-foreground">{d.periodLabel}</td>
                      <td className="text-right text-foreground">{d.shares}</td>
                      <td className="text-right font-mono text-foreground">
                        {d.perShare === null ? "—" : money(d.perShare)}
                      </td>
                      <td className="text-right font-mono text-success">{money(d.total)}</td>
                      <td className="text-muted-foreground pl-3">{formatDate(d.paidAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          }
        </Load>
      </Card>

      <Card className="p-6">
        <div className="font-display font-semibold text-title tracking-title text-foreground mb-3">
          Return Calculator
        </div>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm text-foreground">
              <span>Shares</span>
              <span className="font-mono">{n}</span>
            </div>
            <Slider
              aria-label="Shares"
              value={[n]}
              max={Math.max(100, shares.shares * 2)}
              min={1}
              step={1}
              onValueChange={(v) => setN(v[0] ?? 1)}
              className="mt-2"
            />
          </div>
          <div>
            <div className="flex justify-between text-sm text-foreground">
              <span>Dividend Rate</span>
              <span className="font-mono">{rate}%</span>
            </div>
            <Slider
              aria-label="Dividend rate"
              value={[rate]}
              max={25}
              min={1}
              step={1}
              onValueChange={(v) => setRate(v[0] ?? 1)}
              className="mt-2"
            />
          </div>
          <div className="p-4 rounded-xl bg-secondary border border-primary/20 text-foreground">
            You would earn{" "}
            <span className="font-display font-semibold text-primary">{money(earn)}</span> per year
          </div>
          <p className="text-xs text-muted-foreground">
            An illustration only. Dividends are decided by your cooperative.
          </p>
        </div>
      </Card>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <div className="text-xs uppercase text-primary-foreground/75">{label}</div>
      <div className="text-xl font-display font-semibold">{value}</div>
    </div>
  );
}

function BuyDialog({ price }: { price: number }) {
  const money = useMoney();
  const [count, setCount] = useState("1");
  const [key, setKey] = useState(newIdempotencyKey);
  return (
    <FormDialog
      title="Buy more shares"
      description="Your request goes to the cooperative for approval."
      trigger={
        <Button variant="secondary" className="mt-5">
          Buy More Shares
        </Button>
      }
      submitLabel="Send request"
      success="Request sent"
      onOpenChange={(open) => open && setKey(newIdempotencyKey())}
      onSubmit={() =>
        api.post("/me/shares/purchase-requests", { shares: Number(count) }, idempotent(key))
      }
    >
      <TextField
        label="Number of shares"
        type="number"
        min="1"
        step="1"
        required
        value={count}
        onChange={(e) => setCount(e.target.value)}
      />
      <p className="text-sm text-muted-foreground">Total {money(price * (Number(count) || 0))}</p>
    </FormDialog>
  );
}
