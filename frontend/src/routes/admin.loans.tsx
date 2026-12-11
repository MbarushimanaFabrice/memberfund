import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { CheckField, FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import {
  ApproveLoanDialog,
  RejectDialog,
  RepaymentDialog,
  RestructureDialog,
  ScheduleDialog,
  isOpenLoan,
} from "@/components/app/loan-actions";
import { MemberPicker } from "@/components/app/member-picker";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, errorMessage } from "@/lib/api/client";
import { useApi, useCurrency, useMoney, usePaged, useRefresh } from "@/lib/api/hooks";
import type { Loan, LoanSettings, MemberMatch } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { formatDate, label, toMinor } from "@/lib/format";

export const Route = createFileRoute("/admin/loans")({
  head: () =>
    pageHead("Loan Management", "Review loan applications, track repayments, and configure terms."),
  component: LoansPage,
});

const PURPOSES = ["business", "emergency", "education", "agriculture", "medical", "land", "other"];

type Tab = "applications" | "active" | "settings";

function LoansPage() {
  const can = useCan();
  const [tab, setTab] = useState<Tab>("applications");
  const tabs: { k: Tab; l: string }[] = [
    { k: "applications", l: "Applications" },
    { k: "active", l: "Loans" },
    ...(can("settings.manage") ? [{ k: "settings" as const, l: "Loan Settings" }] : []),
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Loan Management" description="Review applications and track repayments.">
        {can("loans.create") && <NewLoanDialog />}
      </PageHeader>

      <div className="border-b flex gap-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.k}
            role="tab"
            aria-selected={tab === t.k}
            onClick={() => setTab(t.k)}
            className={`px-4 py-2.5 text-sm border-b-2 -mb-px transition-colors ${tab === t.k ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.l}
          </button>
        ))}
      </div>

      {tab === "applications" && <Applications />}
      {tab === "active" && <Portfolio />}
      {tab === "settings" && <Settings />}
    </div>
  );
}

function Applications() {
  const can = useCan();
  const money = useMoney();
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(1);
  const query = usePaged<Loan>("/coop/loans/applications", { status, page, pageSize: 10 });
  return (
    <div className="space-y-3">
      <select
        aria-label="Application status"
        className="h-9 rounded-md border bg-background px-3 text-sm"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select>
      <Load query={query}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Loan Applications" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Applicant</th>
                    <th className="text-right">Amount</th>
                    <th className="text-left">Purpose</th>
                    <th className="text-right">Term</th>
                    <th className="text-left">Date</th>
                    <th className="text-left">Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => (
                    <tr key={l.id}>
                      <td className="font-medium text-foreground">{l.member.fullName}</td>
                      <td className="text-right font-mono font-medium">
                        {money(l.amountRequested)}
                      </td>
                      <td title={l.purposeNote ?? undefined}>{label(l.purpose)}</td>
                      <td className="text-right">{l.termMonths} mo</td>
                      <td className="text-muted-foreground">{formatDate(l.appliedAt)}</td>
                      <td>
                        <StatusBadge>{l.status}</StatusBadge>
                      </td>
                      <td className="text-right">
                        <div className="flex gap-1.5 justify-end">
                          {l.status === "pending" && can("loans.approve") && (
                            <ApproveLoanDialog loan={l} />
                          )}
                          {l.status === "pending" && can("loans.reject") && (
                            <RejectDialog
                              title={`Reject ${l.reference}?`}
                              path={`/coop/loans/${l.id}/reject`}
                            />
                          )}
                          <ScheduleDialog loan={l} />
                        </div>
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

function Portfolio() {
  const can = useCan();
  const money = useMoney();
  const [status, setStatus] = useState("active,overdue");
  const [page, setPage] = useState(1);
  const query = usePaged<Loan>("/coop/loans", { status, page, pageSize: 10 });
  return (
    <div className="space-y-3">
      <select
        aria-label="Loan status"
        className="h-9 rounded-md border bg-background px-3 text-sm"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="active,overdue">Active and overdue</option>
        <option value="overdue">Overdue only</option>
        <option value="paid_off">Paid off</option>
        <option value="restructured">Restructured</option>
      </select>
      <Load query={query}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable title="Loans" server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Member</th>
                    <th className="text-right">Principal</th>
                    <th className="text-right">Rate</th>
                    <th className="text-right">Monthly</th>
                    <th className="text-right">Paid</th>
                    <th className="text-right">Remaining</th>
                    <th className="text-left">Due</th>
                    <th className="text-left">Status</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => (
                    <tr key={l.id}>
                      <td className="font-medium text-foreground">{l.member.fullName}</td>
                      <td className="text-right font-mono">{money(l.principal)}</td>
                      <td className="text-right">{l.annualRate}%</td>
                      <td className="text-right font-mono">{money(l.monthlyPayment)}</td>
                      <td className="text-right font-mono">{money(l.paid)}</td>
                      <td className="text-right font-mono">{money(l.outstanding)}</td>
                      <td className="text-muted-foreground">{formatDate(l.nextDueDate)}</td>
                      <td>
                        <StatusBadge>{l.status}</StatusBadge>
                      </td>
                      <td className="text-right">
                        <div className="flex gap-1.5 justify-end">
                          <ScheduleDialog loan={l} />
                          {isOpenLoan(l.status) && can("loans.repay") && (
                            <RepaymentDialog loan={l} />
                          )}
                          {isOpenLoan(l.status) && can("loans.approve") && (
                            <RestructureDialog loan={l} />
                          )}
                        </div>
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

function Settings() {
  const query = useApi<LoanSettings>("/coop/loans/settings");
  return <Load query={query}>{(data) => <SettingsForm key={data.version} settings={data} />}</Load>;
}

function SettingsForm({ settings }: { settings: LoanSettings }) {
  const refresh = useRefresh();
  const [pending, setPending] = useState(false);
  const terms = [...new Set([3, 6, 12, 24, ...settings.allowedTerms])].sort((a, b) => a - b);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const allowedTerms = data.getAll("terms").map(Number);
    if (!allowedTerms.length) return void toast.error("Choose at least one term.");
    setPending(true);
    try {
      await api.put("/coop/loans/settings", {
        maxLoanToSavingsRatio: Number(data.get("ratio")),
        interestType: data.get("interestType"),
        annualRate: Number(data.get("rate")),
        latePenaltyRate: Number(data.get("penalty")),
        allowedTerms,
        guarantorRequired: data.get("guarantor") === "on",
        maxOpenLoans: Number(data.get("maxOpen")),
        version: settings.version,
      });
      toast.success("Loan settings saved");
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
      if (error instanceof ApiError && error.code === "VERSION_MISMATCH") await refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6 max-w-2xl">
      <form onSubmit={save} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="ratio">Max Loan-to-Savings Ratio</Label>
            <Input
              id="ratio"
              name="ratio"
              type="number"
              min="0.1"
              max="100"
              step="0.1"
              required
              defaultValue={settings.maxLoanToSavingsRatio}
            />
          </div>
          <div>
            <Label htmlFor="interestType">Interest Type</Label>
            <select
              id="interestType"
              name="interestType"
              defaultValue={settings.interestType}
              className="h-9 w-full rounded-md border bg-background px-3 text-sm mt-1"
            >
              <option value="simple">Simple</option>
              <option value="reducing">Reducing balance</option>
            </select>
          </div>
          <div>
            <Label htmlFor="rate">Annual Interest Rate (%)</Label>
            <Input
              id="rate"
              name="rate"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              defaultValue={settings.annualRate}
            />
          </div>
          <div>
            <Label htmlFor="penalty">Late Penalty (%)</Label>
            <Input
              id="penalty"
              name="penalty"
              type="number"
              min="0"
              max="100"
              step="0.1"
              required
              defaultValue={settings.latePenaltyRate}
            />
          </div>
          <div>
            <Label htmlFor="maxOpen">Open loans per member</Label>
            <Input
              id="maxOpen"
              name="maxOpen"
              type="number"
              min="1"
              max="10"
              required
              defaultValue={settings.maxOpenLoans}
            />
          </div>
        </div>
        <fieldset>
          <legend className="text-sm font-medium">Available Terms (months)</legend>
          <div className="flex flex-wrap gap-3 mt-2">
            {terms.map((t) => (
              <label key={t} className="flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  name="terms"
                  value={t}
                  defaultChecked={settings.allowedTerms.includes(t)}
                />{" "}
                {t}
              </label>
            ))}
          </div>
        </fieldset>
        <CheckField
          label="Guarantor required"
          name="guarantor"
          defaultChecked={settings.guarantorRequired}
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save Settings"}
        </Button>
      </form>
    </Card>
  );
}

function NewLoanDialog() {
  const currency = useCurrency();
  const [member, setMember] = useState<MemberMatch | null>(null);
  const [guarantor, setGuarantor] = useState<MemberMatch | null>(null);
  const [open, setOpen] = useState(false);
  const settings = useApi<LoanSettings>("/coop/loans/settings", undefined, { enabled: open });
  return (
    <FormDialog
      title="New loan application"
      description="Apply on behalf of a member. It then waits for approval."
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setMember(null);
          setGuarantor(null);
        }
      }}
      trigger={
        <Button size="sm">
          <Plus className="size-4" /> New Application
        </Button>
      }
      submitLabel="Submit"
      success="Application created"
      onSubmit={(data) => {
        if (!member) throw new ApiError(400, "FORM", "Choose a member first.");
        return api.post("/coop/loans", {
          membershipId: member.id,
          amount: toMinor(String(data.get("amount")), currency),
          purpose: field(data, "purpose"),
          purposeNote: field(data, "note"),
          termMonths: Number(data.get("term")),
          guarantorIds: guarantor ? [guarantor.id] : undefined,
        });
      }}
    >
      <div>
        <div className="text-sm font-medium mb-1">Member</div>
        <MemberPicker value={member} onChange={setMember} />
      </div>
      <TextField
        label={`Amount (${currency})`}
        name="amount"
        type="number"
        min="1"
        step="any"
        required
      />
      <SelectField label="Purpose" name="purpose">
        {PURPOSES.map((p) => (
          <option key={p} value={p}>
            {label(p)}
          </option>
        ))}
      </SelectField>
      <SelectField label="Term" name="term">
        {settings.data?.allowedTerms.map((t) => (
          <option key={t} value={t}>
            {t} months
          </option>
        ))}
      </SelectField>
      <TextField label="Note (optional)" name="note" maxLength={500} />
      {settings.data?.guarantorRequired && (
        <div>
          <div className="text-sm font-medium mb-1">Guarantor</div>
          <MemberPicker value={guarantor} onChange={setGuarantor} />
        </div>
      )}
    </FormDialog>
  );
}
