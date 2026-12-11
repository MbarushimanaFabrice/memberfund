import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { MemberPicker } from "@/components/app/member-picker";
import { SavingsReceiptView } from "@/components/app/receipt";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { api, errorMessage, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useCurrency, useMoney, useRefresh, useToday } from "@/lib/api/hooks";
import type { MemberMatch, SavingsTxn } from "@/lib/api/types";
import { download } from "@/lib/files";
import { toMinor } from "@/lib/format";
import { pageHead } from "@/lib/page-head";
import { ArrowDownLeft, ArrowUpRight, Printer, Plus, CheckCircle2, Download } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/secretary/record")({
  head: () =>
    pageHead("Record Saving", "Capture a member deposit or withdrawal and print a receipt."),
  component: RecordTransaction,
});

function RecordTransaction() {
  const currency = useCurrency();
  const money = useMoney();
  const today = useToday();
  const refresh = useRefresh();
  const [selected, setSelected] = useState<MemberMatch | null>(null);
  const [type, setType] = useState<"deposit" | "withdrawal">("deposit");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");
  const [receipt, setReceipt] = useState<SavingsTxn | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const minor = toMinor(amount, currency);
    if (!selected || !(minor > 0)) return void toast.error("Select a member and enter an amount");
    setPending(true);
    try {
      setReceipt(
        await api.post<SavingsTxn>(
          "/coop/savings/transactions",
          {
            membershipId: selected.id,
            type,
            amount: minor,
            txnDate: date || today,
            note: note.trim() || undefined,
          },
          idempotent(key),
        ),
      );
      toast.success("Transaction recorded successfully");
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  function reset() {
    setSelected(null);
    setAmount("");
    setNote("");
    setReceipt(null);
    setKey(newIdempotencyKey());
  }

  const toggle = (value: typeof type) =>
    `p-2.5 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-all ${type === value ? "bg-primary text-primary-foreground shadow-soft" : "text-body hover:text-foreground"}`;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="print:hidden">
        <PageHeader
          title="Record Saving Transaction"
          description="Capture a deposit or withdrawal for a member."
        />
      </div>

      {!receipt && (
        <Card className="p-6">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <div className="text-sm font-medium mb-2">Member</div>
              <MemberPicker
                value={selected}
                onChange={(m) => {
                  setSelected(m);
                  setKey(newIdempotencyKey());
                }}
              />
            </div>

            <div>
              <div className="text-sm font-medium">Transaction Type</div>
              <div className="grid grid-cols-2 gap-2 mt-2 rounded-xl bg-muted p-1">
                <button
                  type="button"
                  aria-pressed={type === "deposit"}
                  onClick={() => setType("deposit")}
                  className={toggle("deposit")}
                >
                  <ArrowDownLeft className="size-4" /> Deposit
                </button>
                <button
                  type="button"
                  aria-pressed={type === "withdrawal"}
                  onClick={() => setType("withdrawal")}
                  className={toggle("withdrawal")}
                >
                  <ArrowUpRight className="size-4" /> Withdrawal
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="amount">Amount</Label>
                <div className="relative mt-2">
                  <span className="absolute left-3 top-2 text-sm text-muted-foreground">
                    {currency}
                  </span>
                  <Input
                    id="amount"
                    className="pl-12"
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  required
                  max={today}
                  value={date || today}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-2"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="note">Note</Label>
              <Input
                id="note"
                value={note}
                maxLength={500}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional"
                className="mt-2"
              />
            </div>

            <Button type="submit" className="w-full" disabled={pending}>
              {pending ? "Recording…" : "Record Transaction"}
            </Button>
          </form>
        </Card>
      )}

      {receipt && (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-center gap-3 rounded-xl bg-success-soft px-4 py-3 text-sm text-success print:hidden"
          >
            <CheckCircle2 className="size-5 shrink-0" />
            <span>
              {receipt.type === "withdrawal" ? "Withdrawal" : "Deposit"} of{" "}
              <span className="font-semibold">{money(receipt.amount)}</span> recorded for{" "}
              {receipt.member.fullName}.
            </span>
          </div>
          <SavingsReceiptView transactionId={receipt.id} />
          <div className="flex flex-wrap gap-3 print:hidden">
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" /> Print Receipt
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => void download(`/coop/savings/transactions/${receipt.id}/receipt.pdf`)}
            >
              <Download className="h-4 w-4 mr-2" /> Download PDF
            </Button>
            <Button className="flex-1" onClick={reset}>
              <Plus className="h-4 w-4 mr-2" /> Record Another
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
