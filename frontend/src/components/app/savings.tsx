import { Plus, Undo2 } from "lucide-react";
import { useState } from "react";
import { ReceiptActions } from "@/components/app/receipt";
import { FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { MemberPicker } from "@/components/app/member-picker";
import { Button } from "@/components/ui/button";
import { api, ApiError, idempotent, newIdempotencyKey } from "@/lib/api/client";
import { useCurrency, useToday } from "@/lib/api/hooks";
import type { MemberMatch, SavingsTxn } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { toMinor } from "@/lib/format";

export function RecordSavingDialog() {
  const currency = useCurrency();
  const today = useToday();
  const [member, setMember] = useState<MemberMatch | null>(null);
  const [key, setKey] = useState(newIdempotencyKey);
  return (
    <FormDialog
      title="Record Transaction"
      trigger={
        <Button size="sm">
          <Plus className="size-4" /> Record Saving
        </Button>
      }
      submitLabel="Confirm"
      success="Transaction recorded"
      onOpenChange={(open) => {
        if (!open) return;
        setMember(null);
        setKey(newIdempotencyKey());
      }}
      onSubmit={(data) => {
        if (!member) throw new ApiError(400, "FORM", "Choose a member first.");
        return api.post(
          "/coop/savings/transactions",
          {
            membershipId: member.id,
            type: field(data, "type"),
            amount: toMinor(String(data.get("amount")), currency),
            txnDate: field(data, "txnDate"),
            note: field(data, "note"),
          },
          idempotent(key),
        );
      }}
    >
      <div>
        <div className="text-sm font-medium mb-1">Member</div>
        <MemberPicker value={member} onChange={setMember} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SelectField label="Type" name="type">
          <option value="deposit">Deposit</option>
          <option value="withdrawal">Withdrawal</option>
        </SelectField>
        <TextField
          label={`Amount (${currency})`}
          name="amount"
          type="number"
          min="1"
          step="any"
          required
        />
      </div>
      <TextField
        key={today}
        label="Date"
        name="txnDate"
        type="date"
        required
        defaultValue={today}
        max={today}
      />
      <TextField label="Note" name="note" placeholder="Optional…" maxLength={500} />
    </FormDialog>
  );
}

export function TransactionActions({ txn }: { txn: SavingsTxn }) {
  const can = useCan();
  const [key, setKey] = useState(newIdempotencyKey);
  return (
    <div className="flex justify-end gap-1">
      <ReceiptActions transactionId={txn.id} reference={txn.reference} />
      {can("savings.delete") && txn.status === "confirmed" && txn.type !== "reversal" && (
        <FormDialog
          title={`Reverse ${txn.reference}?`}
          description="A reversing entry is added. The original stays on record."
          trigger={
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Reverse ${txn.reference}`}
              title="Reverse"
            >
              <Undo2 className="size-3.5" />
            </Button>
          }
          submitLabel="Reverse"
          destructive
          success="Transaction reversed"
          onOpenChange={(open) => open && setKey(newIdempotencyKey())}
          onSubmit={(data) =>
            api.post(
              `/coop/savings/transactions/${txn.id}/reverse`,
              { reason: field(data, "reason") },
              idempotent(key),
            )
          }
        >
          <TextField label="Reason" name="reason" required minLength={3} maxLength={500} />
        </FormDialog>
      )}
    </div>
  );
}
