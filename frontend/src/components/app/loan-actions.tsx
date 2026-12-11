import { useState } from "react";
import { FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { Load } from "@/components/app/states";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useAction, useApi, useCurrency, useMoney, useToday } from "@/lib/api/hooks";
import type { Loan, LoanDetail } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { formatDate, label, toMajor, toMinor } from "@/lib/format";

export const PAYMENT_METHODS = ["cash", "mobile_money", "bank", "savings_deduction"];

export const isOpenLoan = (status: string) => status === "active" || status === "overdue";

export function MethodOptions() {
  return (
    <>
      {PAYMENT_METHODS.map((m) => (
        <option key={m} value={m}>
          {label(m)}
        </option>
      ))}
    </>
  );
}

export function RepaymentDialog({ loan }: { loan: Loan }) {
  const today = useToday();
  const currency = useCurrency();
  const [key, setKey] = useState(newIdempotencyKey);
  return (
    <FormDialog
      title={`Record repayment · ${loan.reference}`}
      trigger={<Button size="sm">Record repayment</Button>}
      submitLabel="Record"
      success="Repayment recorded"
      onOpenChange={(open) => open && setKey(newIdempotencyKey())}
      onSubmit={(data) =>
        api.post(
          `/coop/loans/${loan.id}/repayments`,
          {
            amount: toMinor(String(data.get("amount")), currency),
            paidOn: field(data, "paidOn"),
            method: field(data, "method"),
            note: field(data, "note"),
          },
          idempotent(key),
        )
      }
    >
      <TextField
        label={`Amount (${currency})`}
        name="amount"
        type="number"
        min="1"
        step="any"
        required
        defaultValue={
          loan.monthlyPayment
            ? toMajor(Math.min(loan.monthlyPayment, loan.outstanding), currency)
            : ""
        }
      />
      <TextField
        label="Paid on"
        name="paidOn"
        type="date"
        required
        defaultValue={today}
        max={today}
      />
      <SelectField label="Method" name="method">
        <MethodOptions />
      </SelectField>
      <TextField label="Note (optional)" name="note" maxLength={500} />
    </FormDialog>
  );
}

export function RestructureDialog({ loan }: { loan: Loan }) {
  return (
    <FormDialog
      title={`Restructure ${loan.reference}`}
      description="The remaining balance is spread over a new term."
      trigger={
        <Button size="sm" variant="outline">
          Restructure
        </Button>
      }
      submitLabel="Restructure"
      success="Loan restructured"
      onSubmit={(data) =>
        api.post(`/coop/loans/${loan.id}/restructure`, {
          newTermMonths: Number(data.get("term")),
          newAnnualRate: field(data, "rate") === undefined ? undefined : Number(data.get("rate")),
          reason: field(data, "reason"),
        })
      }
    >
      <TextField
        label="New term (months)"
        name="term"
        type="number"
        min="1"
        max="360"
        required
        defaultValue={loan.termMonths}
      />
      <TextField
        label="New annual rate % (optional)"
        name="rate"
        type="number"
        min="0"
        max="100"
        step="0.1"
        placeholder={String(loan.annualRate ?? "")}
      />
      <TextField label="Reason" name="reason" required minLength={3} maxLength={500} />
    </FormDialog>
  );
}

function Schedule({ id }: { id: string }) {
  const money = useMoney();
  const can = useCan();
  const detail = useApi<LoanDetail>(`/coop/loans/${id}`);
  const markPaid = useAction(
    (seq: number) =>
      api.post(
        `/coop/loans/${id}/installments/${seq}/mark-paid`,
        { method: "cash" },
        idempotent(newIdempotencyKey()),
      ),
    { success: "Installment marked paid" },
  );
  return (
    <Load query={detail}>
      {(loan) => {
        const next = loan.schedule.find((i) => i.status !== "paid")?.seq;
        return (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Outstanding {money(loan.outstanding)} · Paid {money(loan.paid)}
              {loan.rejectionReason ? ` · Rejected: ${loan.rejectionReason}` : ""}
            </p>
            {loan.schedule.length === 0 && (
              <p className="text-sm text-muted-foreground">No repayment schedule yet.</p>
            )}
            {loan.schedule.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-muted-foreground border-b">
                    <tr>
                      <th className="text-left py-2">#</th>
                      <th className="text-left">Due</th>
                      <th className="text-right">Amount</th>
                      <th className="text-left pl-3">Status</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {loan.schedule.map((i) => (
                      <tr key={i.seq} className="border-b">
                        <td className="py-2">{i.seq}</td>
                        <td>{formatDate(i.dueDate)}</td>
                        <td className="text-right font-mono">{money(i.amountDue)}</td>
                        <td className="pl-3">
                          <StatusBadge>{i.status}</StatusBadge>
                        </td>
                        <td className="text-right">
                          {i.seq === next && isOpenLoan(loan.status) && can("loans.repay") && (
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={markPaid.isPending}
                              onClick={() => markPaid.mutate(i.seq)}
                            >
                              Mark paid
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      }}
    </Load>
  );
}

export function ScheduleDialog({ loan }: { loan: Loan }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Schedule
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {loan.reference} · {loan.member.fullName}
            </DialogTitle>
            <DialogDescription>Repayment schedule</DialogDescription>
          </DialogHeader>
          {open && <Schedule id={loan.id} />}
        </DialogContent>
      </Dialog>
    </>
  );
}

export function ApproveLoanDialog({ loan }: { loan: Loan }) {
  const currency = useCurrency();
  return (
    <FormDialog
      title={`Approve ${loan.reference}`}
      description={`${loan.member.fullName} asked for this loan. Approving disburses it.`}
      trigger={<Button size="sm">Approve</Button>}
      submitLabel="Approve and disburse"
      success="Loan approved"
      onSubmit={(data) =>
        api.post(`/coop/loans/${loan.id}/approve`, {
          principal: toMinor(String(data.get("principal")), currency),
          firstDueDate: field(data, "firstDueDate"),
          disbursementMethod: field(data, "method"),
        })
      }
    >
      <TextField
        label={`Principal (${currency})`}
        name="principal"
        type="number"
        min="1"
        step="any"
        required
        defaultValue={toMajor(loan.amountRequested, currency)}
      />
      <TextField label="First due date (optional)" name="firstDueDate" type="date" />
      <SelectField label="Disbursed by" name="method">
        <MethodOptions />
      </SelectField>
    </FormDialog>
  );
}

export function RejectDialog({
  title,
  path,
  trigger,
}: {
  title: string;
  path: string;
  trigger?: React.ReactNode;
}) {
  return (
    <FormDialog
      title={title}
      trigger={
        trigger ?? (
          <Button size="sm" variant="outline">
            Reject
          </Button>
        )
      }
      submitLabel="Reject"
      destructive
      success="Rejected"
      onSubmit={(data) => api.post(path, { reason: field(data, "reason") })}
    >
      <TextField label="Reason" name="reason" required minLength={3} maxLength={500} />
    </FormDialog>
  );
}
