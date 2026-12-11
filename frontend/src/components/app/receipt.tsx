import { Download, FileText, Printer } from "lucide-react";
import { useState } from "react";
import { Load } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useApi } from "@/lib/api/hooks";
import type { SavingsReceipt } from "@/lib/api/types";
import { formatMoney } from "@/lib/format";
import { download } from "@/lib/files";
import { cn } from "@/lib/utils";

/** "coop": staff, any member's receipt. "me": a member, only their own. */
export type ReceiptScope = "coop" | "me";
const receiptPath = (scope: ReceiptScope, id: string) =>
  `/${scope === "me" ? "me" : "coop"}/savings/transactions/${id}/receipt`;

const longDate = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const recordedTime = (iso: string, timeZone: string) =>
  new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  });

/** A savings receipt on screen, laid out like the PDF: who, what, the balance, the details. */
export function ReceiptDocument({
  receipt: r,
  className,
}: {
  receipt: SavingsReceipt;
  className?: string;
}) {
  const money = (value: number) => formatMoney(value, r.currency);
  const reversed = r.status === "reversed";
  const coopLines = [
    r.cooperative.email,
    r.cooperative.phone,
    r.cooperative.location,
    r.cooperative.registrationNumber ? `Reg. no. ${r.cooperative.registrationNumber}` : null,
  ].filter(Boolean);
  const memberLines = [`Member ${r.member.memberNumber}`, r.member.phone, r.member.email].filter(
    Boolean,
  );

  return (
    <article
      aria-label={`Receipt ${r.reference}`}
      className={cn(
        "receipt bg-card text-foreground rounded-2xl border border-border p-6 sm:p-10 print:rounded-none print:border-0 print:p-0",
        className,
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-6">
        <h2 className="text-title font-semibold tracking-title max-w-[60%] pt-2">
          {r.cooperative.name}
        </h2>
        <div className="text-right ml-auto">
          <p className="text-4xl sm:text-5xl font-normal tracking-display leading-none">RECEIPT</p>
          <p className="mt-4 text-sm font-semibold font-mono">#{r.reference}</p>
          <p className="text-caption text-muted-foreground">{r.description}</p>
        </div>
      </header>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-[1fr_1.4fr] gap-6 text-caption">
        <div className="space-y-1">
          {coopLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {r.direction > 0 ? "Received from" : "Paid to"}
          </p>
          <p className="font-medium">{r.member.fullName}</p>
          {memberLines.map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      </div>

      <h3 className="mt-12 text-display font-normal tracking-display">Description</h3>
      <div className="mt-4 border-y border-border py-5 flex justify-between gap-4 text-sm">
        <div className="min-w-0">
          <p>{r.description}</p>
          {r.note && <p className="text-caption text-muted-foreground mt-1">{r.note}</p>}
        </div>
        <p className="font-mono whitespace-nowrap">{money(r.amount)}</p>
      </div>

      <div className="flex justify-end">
        <dl className="w-full sm:w-1/2 text-sm">
          <div className="flex justify-between gap-4 pt-5">
            <dt>Balance before</dt>
            <dd className="font-mono">{money(r.balanceBefore)}</dd>
          </div>
          <div className="flex justify-between gap-4 pt-3">
            <dt>{r.direction > 0 ? "Paid in" : "Paid out"}</dt>
            <dd className="font-mono">
              {r.direction > 0 ? "+" : "-"} {money(r.amount)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 pt-3 pb-5 border-b border-border font-semibold">
            <dt>New balance</dt>
            <dd className="font-mono">{money(r.balanceAfter)}</dd>
          </div>
          <div className="flex justify-between gap-4 py-5">
            <dt>Date</dt>
            <dd>{longDate(r.txnDate)}</dd>
          </div>
        </dl>
      </div>

      <div className="border-t border-border pt-8 grid grid-cols-1 sm:grid-cols-2 gap-8">
        <section>
          <h3 className="text-title font-normal tracking-title">Transaction details</h3>
          <dl className="mt-4 grid grid-cols-[110px_1fr] gap-y-1.5 text-caption">
            <dt className="text-muted-foreground">Reference</dt>
            <dd className="font-mono">{r.reference}</dd>
            <dt className="text-muted-foreground">Recorded by</dt>
            <dd>{r.recordedBy}</dd>
            <dt className="text-muted-foreground">Recorded at</dt>
            <dd>{recordedTime(r.recordedAt, r.timezone)}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd className={cn(reversed && "text-destructive font-medium")}>
              {reversed ? "Reversed" : "Confirmed"}
            </dd>
          </dl>
        </section>
        <section>
          <h3 className="text-title font-normal tracking-title">Note</h3>
          <p className="mt-4 text-caption leading-relaxed">{r.statement}</p>
          {reversed && (
            <p className="mt-3 text-caption font-semibold text-destructive">
              This transaction was reversed and no longer counts in the balance.
            </p>
          )}
        </section>
      </div>
    </article>
  );
}

/** Loads and shows the receipt of one savings transaction. */
export function SavingsReceiptView({
  transactionId,
  scope = "coop",
  className,
}: {
  transactionId: string;
  scope?: ReceiptScope;
  className?: string;
}) {
  const receipt = useApi<SavingsReceipt>(receiptPath(scope, transactionId));
  return (
    <Load query={receipt}>
      {(data) => <ReceiptDocument receipt={data} className={className} />}
    </Load>
  );
}

/** View (in a dialog, with print) and download buttons for one transaction's receipt. */
export function ReceiptActions({
  transactionId,
  reference,
  scope = "coop",
}: {
  transactionId: string;
  reference: string;
  scope?: ReceiptScope;
}) {
  const [open, setOpen] = useState(false);
  const pdf = () => void download(`${receiptPath(scope, transactionId)}.pdf`);
  return (
    <div className="flex justify-end gap-1">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            size="sm"
            variant="ghost"
            aria-label={`View receipt ${reference}`}
            title="View receipt"
          >
            <FileText className="size-3.5" />
          </Button>
        </DialogTrigger>
        <DialogContent className="receipt-dialog sm:max-w-3xl p-3 sm:p-4 gap-3">
          <DialogTitle className="sr-only">Receipt {reference}</DialogTitle>
          <DialogDescription className="sr-only">
            The receipt of transaction {reference}, ready to print or download.
          </DialogDescription>
          {/* Loaded only when opened, so long lists don't fetch every receipt. */}
          {open && (
            <SavingsReceiptView
              transactionId={transactionId}
              scope={scope}
              className="border-0 p-4 sm:p-8"
            />
          )}
          <div className="flex flex-wrap gap-2 px-1 print:hidden">
            <Button variant="outline" className="flex-1" onClick={() => window.print()}>
              <Printer className="size-4" /> Print
            </Button>
            <Button className="flex-1" onClick={pdf}>
              <Download className="size-4" /> Download PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`Download receipt ${reference}`}
        title="Download receipt (PDF)"
        onClick={pdf}
      >
        <Download className="size-3.5" />
      </Button>
    </div>
  );
}
