import { AnimatePresence, motion } from "framer-motion";
import { ReceiptActions } from "@/components/app/receipt";
import { X } from "lucide-react";
import { useState } from "react";
import { FormDialog, TextField, field } from "@/components/app/forms";
import {
  RepaymentDialog,
  RestructureDialog,
  ScheduleDialog,
  isOpenLoan,
} from "@/components/app/loan-actions";
import { ChangeRoleDialog, EditMemberDialog } from "@/components/app/member-dialogs";
import { Empty, Load } from "@/components/app/states";
import { UserAvatar } from "@/components/app/user-avatar";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { useAction, useApi, useMoney, usePaged } from "@/lib/api/hooks";
import type { Loan, MemberDetail, MyShares, SavingsTxn } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { download } from "@/lib/files";
import { formatDate, label } from "@/lib/format";

type Tab = "overview" | "savings" | "loans" | "shares";

export function MemberDrawer({
  memberId,
  onClose,
}: {
  memberId: string | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {memberId && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 z-40"
          />
          <motion.aside
            aria-label="Member details"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 h-screen w-full max-w-lg bg-card border-l z-50 flex flex-col"
          >
            <Details key={memberId} id={memberId} onClose={onClose} />
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function Details({ id, onClose }: { id: string; onClose: () => void }) {
  const can = useCan();
  const [tab, setTab] = useState<Tab>("overview");
  const member = useApi<MemberDetail>(`/coop/members/${id}`);
  const tabs: Tab[] = ["overview"];
  if (can("savings.view")) tabs.push("savings");
  if (can("loans.view")) tabs.push("loans");
  if (can("shares.view")) tabs.push("shares");
  const close = (
    <button onClick={onClose} aria-label="Close" className="p-1 hover:bg-muted rounded self-start">
      <X className="h-4 w-4" />
    </button>
  );

  if (!member.data)
    return (
      <div className="p-5 space-y-4 flex flex-col">
        <div className="flex justify-end">{close}</div>
        <Load query={member}>{() => null}</Load>
      </div>
    );
  const m = member.data;

  return (
    <>
      <div className="p-5 border-b flex items-start gap-4">
        <UserAvatar name={m.fullName} src={m.avatarUrl} className="h-14 w-14" />
        <div className="flex-1 min-w-0">
          <div className="font-display font-semibold text-lg">{m.fullName}</div>
          <div className="text-xs text-muted-foreground">
            {m.memberNumber} · Joined {formatDate(m.joinedAt)}
          </div>
          <div className="text-xs text-muted-foreground truncate">
            {[m.email, m.phone].filter(Boolean).join(" · ")}
          </div>
          <div className="mt-1 flex gap-1.5">
            <Badge className="bg-success/15 text-success border-0">{m.role.name}</Badge>
            <StatusBadge>{m.status}</StatusBadge>
          </div>
        </div>
        {close}
      </div>
      <div className="border-b px-5 flex gap-1" role="tablist">
        {tabs.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`px-3 py-2 text-sm capitalize border-b-2 ${tab === t ? "border-success text-foreground" : "border-transparent text-muted-foreground"}`}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {tab === "overview" && <OverviewTab member={m} />}
        {tab === "savings" && <SavingsTab id={id} />}
        {tab === "loans" && <LoansTab id={id} />}
        {tab === "shares" && <SharesTab id={id} />}
      </div>
      <Actions member={m} />
    </>
  );
}

function OverviewTab({ member }: { member: MemberDetail }) {
  const money = useMoney();
  const o = member.overview;
  return (
    <div className="grid grid-cols-2 gap-3">
      {[
        { l: "Savings Balance", v: money(o.savings) },
        { l: "Loan Balance", v: money(o.loanOutstanding) },
        { l: `Shares Value (${o.shares})`, v: money(o.shareValue) },
        { l: "Dividends Earned", v: money(o.dividendsEarned) },
        { l: "Monthly Contribution", v: money(member.monthlyContribution) },
        { l: "National ID", v: member.nationalId ?? "—" },
      ].map((s) => (
        <Card key={s.l} className="p-4">
          <div className="text-xs text-muted-foreground">{s.l}</div>
          <div className="font-display font-semibold mt-1 break-words">{s.v}</div>
        </Card>
      ))}
    </div>
  );
}

function SavingsTab({ id }: { id: string }) {
  const money = useMoney();
  const query = usePaged<SavingsTxn>(`/coop/members/${id}/savings`, { pageSize: 20 });
  return (
    <Load query={query}>
      {({ data }) =>
        data.length === 0 ? (
          <Empty>No savings yet.</Empty>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground border-b">
              <tr>
                <th className="text-left py-2">Date</th>
                <th className="text-left">Type</th>
                <th className="text-right">Amount</th>
                <th className="text-right">Balance</th>
                <th className="text-right">
                  <span className="sr-only">Receipt</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((t) => (
                <tr key={t.id} className="border-b">
                  <td className="py-2">{formatDate(t.txnDate)}</td>
                  <td>{label(t.type)}</td>
                  <td className="text-right font-mono">
                    {t.direction < 0 ? "−" : ""}
                    {money(t.amount)}
                  </td>
                  <td className="text-right font-mono">{money(t.balanceAfter)}</td>
                  <td className="text-right">
                    {t.type !== "reversal" && (
                      <ReceiptActions transactionId={t.id} reference={t.reference} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
      }
    </Load>
  );
}

function LoansTab({ id }: { id: string }) {
  const money = useMoney();
  const can = useCan();
  const query = useApi<Loan[]>(`/coop/members/${id}/loans`);
  return (
    <Load query={query}>
      {(loans) =>
        loans.length === 0 ? (
          <Empty>No loans.</Empty>
        ) : (
          <div className="space-y-3">
            {loans.map((l) => (
              <Card key={l.id} className="p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="font-semibold">{l.reference}</span>
                  <StatusBadge>{l.status}</StatusBadge>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Principal</span>
                  <span className="font-mono">{money(l.principal ?? l.amountRequested)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Interest</span>
                  <span>{l.annualRate === null ? "—" : `${l.annualRate}%`}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Monthly</span>
                  <span className="font-mono">
                    {l.monthlyPayment === null ? "—" : money(l.monthlyPayment)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Outstanding</span>
                  <span className="font-mono">{money(l.outstanding)}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-2">
                  <ScheduleDialog loan={l} />
                  {isOpenLoan(l.status) && can("loans.repay") && <RepaymentDialog loan={l} />}
                  {isOpenLoan(l.status) && can("loans.approve") && <RestructureDialog loan={l} />}
                </div>
              </Card>
            ))}
          </div>
        )
      }
    </Load>
  );
}

function SharesTab({ id }: { id: string }) {
  const money = useMoney();
  const query = useApi<{ shares: number; value: number; history: MyShares["purchases"] }>(
    `/coop/members/${id}/shares`,
  );
  return (
    <Load query={query}>
      {(s) => (
        <Card className="p-4 text-sm space-y-2">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Shares Held</span>
            <span className="font-mono">{s.shares}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Value</span>
            <span className="font-mono">{money(s.value)}</span>
          </div>
          {s.history.map((h, i) => (
            <div key={i} className="flex justify-between text-xs text-muted-foreground">
              <span>
                {formatDate(h.date)} · {label(h.type)}
              </span>
              <span>
                {h.shares} shares · {money(h.total)}
              </span>
            </div>
          ))}
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            disabled={s.shares === 0}
            onClick={() => void download(`/coop/members/${id}/share-certificate.pdf`)}
          >
            Download Certificate
          </Button>
        </Card>
      )}
    </Load>
  );
}

function Actions({ member }: { member: MemberDetail }) {
  const can = useCan();
  const reactivate = useAction(() => api.post(`/coop/members/${member.id}/reactivate`), {
    success: "Member reactivated",
  });
  const resend = useAction(() => api.post(`/coop/members/${member.id}/resend-invitation`), {
    success: "Invitation sent",
  });
  const inactive = member.status === "inactive";
  return (
    <div className="p-4 border-t flex flex-wrap gap-2">
      {can("members.edit") && <EditMemberDialog member={member} />}
      {can("settings.manage") && <ChangeRoleDialog member={member} />}
      {member.status === "invited" && can("members.add") && (
        <Button
          variant="outline"
          className="flex-1"
          disabled={resend.isPending}
          onClick={() => resend.mutate()}
        >
          Resend invite
        </Button>
      )}
      {can("members.remove") && inactive && (
        <Button
          className="flex-1"
          disabled={reactivate.isPending}
          onClick={() => reactivate.mutate()}
        >
          Reactivate
        </Button>
      )}
      {can("members.remove") && !inactive && (
        <FormDialog
          title={`Deactivate ${member.fullName}?`}
          description="They lose access until reactivated. Their records are kept."
          trigger={
            <Button variant="destructive" className="flex-1">
              Deactivate
            </Button>
          }
          submitLabel="Deactivate"
          destructive
          success="Member deactivated"
          onSubmit={(data) =>
            api.post(`/coop/members/${member.id}/deactivate`, { reason: field(data, "reason") })
          }
        >
          <TextField label="Reason (optional)" name="reason" maxLength={500} />
        </FormDialog>
      )}
    </div>
  );
}
