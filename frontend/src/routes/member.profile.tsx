import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ActivityLog } from "@/components/app/activity-log";
import { EmailNotificationsSwitch, useEmailSettings } from "@/components/app/email-settings";
import { ActiveSessions } from "@/components/app/sessions";
import { Load } from "@/components/app/states";
import { UserAvatar } from "@/components/app/user-avatar";
import { api, errorMessage } from "@/lib/api/client";
import { useAction, useApi, useRefresh } from "@/lib/api/hooks";
import type { MemberPreferences, MyLoans, Profile as Me } from "@/lib/api/types";
import { logout, reloadSession } from "@/lib/auth/session";
import { download } from "@/lib/files";
import { pageHead } from "@/lib/page-head";
import { Award, Download, FileSignature, FileText, LogOut } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/member/profile")({
  head: () =>
    pageHead("My Profile", "Manage your member account details, password, and documents."),
  component: Profile,
});

const PREFERENCES: [keyof MemberPreferences, string][] = [
  ["deposit", "New deposit"],
  ["loanApproval", "Loan approval"],
  ["paymentReminder", "Payment reminder"],
  ["dividend", "Dividend distributed"],
];

function Profile() {
  const navigate = useNavigate();
  const profile = useApi<Me>("/me/profile");
  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Load query={profile} rows={4}>
        {(me) => (
          <>
            <Header me={me} />
            <PersonalInfo key={`${me.fullName}|${me.email}|${me.phone}`} me={me} />
          </>
        )}
      </Load>
      <Password />
      <Preferences />
      <Card className="p-6 space-y-3">
        <div>
          <div className="font-display font-semibold text-title tracking-title text-foreground">
            Active sessions
          </div>
          <p className="text-caption text-muted-foreground">
            Devices signed in to your account. Sign out any you don't recognise.
          </p>
        </div>
        <ActiveSessions />
      </Card>
      <Documents />
      <section className="space-y-3">
        <h2 className="font-display font-semibold text-title tracking-title text-foreground">
          My activity and sign-ins
        </h2>
        <ActivityLog
          path="/me/activity"
          title="My activity"
          categories={["security", "account", "money", "documents"]}
        />
      </section>
      <button
        onClick={async () => {
          await logout();
          await navigate({ to: "/login" });
        }}
        className="flex items-center justify-center gap-2 w-full p-3 rounded-xl text-destructive border border-destructive/30 bg-danger-soft/50 hover:bg-danger-soft transition-colors"
      >
        <LogOut className="h-4 w-4" /> Log Out
      </button>
    </div>
  );
}

function Header({ me }: { me: Me }) {
  const input = useRef<HTMLInputElement>(null);
  const avatar = useAction(
    async (file: File) => {
      await api.upload("/me/avatar", file);
      await reloadSession();
    },
    { success: "Photo updated" },
  );
  return (
    <Card className="p-6 flex flex-wrap items-center gap-4">
      <UserAvatar name={me.fullName} src={me.avatarUrl} className="h-16 w-16" />
      <div className="flex-1 min-w-0">
        <div className="font-display font-semibold text-foreground text-lg">{me.fullName}</div>
        <div className="text-xs text-muted-foreground">
          {me.memberNumber} · {me.cooperative.name}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) avatar.mutate(file);
          e.target.value = "";
        }}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={avatar.isPending}
        onClick={() => input.current?.click()}
      >
        Change Avatar
      </Button>
    </Card>
  );
}

function PersonalInfo({ me }: { me: Me }) {
  const refresh = useRefresh();
  const [email, setEmail] = useState(me.email ?? "");
  const [pending, setPending] = useState(false);
  const emailChanged = email.trim() !== (me.email ?? "");

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fullName = String(data.get("fullName")).trim();
    const phone = String(data.get("phone")).trim();
    const body = {
      fullName: fullName !== me.fullName ? fullName : undefined,
      phone: phone && phone !== me.phone ? phone : undefined,
      email: emailChanged ? email.trim() : undefined,
      currentPassword: emailChanged ? String(data.get("currentPassword")) || undefined : undefined,
    };
    if (!body.fullName && !body.phone && !body.email) return void toast.info("Nothing to change.");
    setPending(true);
    try {
      await api.patch("/me/profile", body);
      toast.success("Profile saved");
      await reloadSession();
      await refresh();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={save} className="space-y-4">
        <div className="font-display font-semibold text-title tracking-title text-foreground">
          Personal Information
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Full Name"
            name="fullName"
            required
            minLength={2}
            defaultValue={me.fullName}
          />
          <Field
            label="Email"
            name="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <Field label="Phone" name="phone" defaultValue={me.phone ?? ""} />
          <Field label="National ID" defaultValue={me.nationalId ?? ""} readOnly />
          {emailChanged && (
            <Field
              label="Current password (needed to change email)"
              name="currentPassword"
              type="password"
              autoComplete="current-password"
            />
          )}
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save Changes"}
        </Button>
      </form>
    </Card>
  );
}

function Password() {
  const [pending, setPending] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const newPassword = String(data.get("newPassword"));
    if (newPassword.length < 8)
      return void toast.error("The new password must be at least 8 characters.");
    setPending(true);
    try {
      await api.post("/me/password", {
        currentPassword: String(data.get("currentPassword")) || undefined,
        newPassword,
      });
      toast.success("Password updated");
      form.reset();
      await reloadSession();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={save} className="space-y-4">
        <div className="font-display font-semibold text-title tracking-title text-foreground">
          Change Password
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field
            label="Current Password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
          />
          <Field
            label="New Password"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Updating…" : "Update Password"}
        </Button>
      </form>
    </Card>
  );
}

function Preferences() {
  const query = useApi<MemberPreferences>("/me/notification-preferences");
  const email = useEmailSettings();
  const save = useAction(
    (next: MemberPreferences) => api.put("/me/notification-preferences", next),
    { success: "Preferences saved" },
  );
  const off = !email.enabled;
  return (
    <Card className="p-6 space-y-4">
      <div className="font-display font-semibold text-title tracking-title text-foreground">
        Notification Preferences
      </div>
      <EmailNotificationsSwitch />
      <div className="border-t border-border pt-4 space-y-3">
        <p className="text-caption text-muted-foreground">
          {off
            ? "Email notifications are off, so these choices don't apply until you turn them back on."
            : "Choose which emails you get from this cooperative."}
        </p>
        <Load query={query} rows={2}>
          {(values) => (
            <>
              {PREFERENCES.map(([key, text]) => (
                <div
                  key={key}
                  className={`flex items-center justify-between ${off ? "opacity-50" : ""}`}
                >
                  <span className="text-sm text-foreground">{text}</span>
                  <Switch
                    aria-label={text}
                    checked={values[key] && !off}
                    disabled={save.isPending || off}
                    onCheckedChange={(checked) => save.mutate({ ...values, [key]: checked })}
                  />
                </div>
              ))}
            </>
          )}
        </Load>
      </div>
    </Card>
  );
}

function Documents() {
  const loans = useApi<MyLoans>("/me/loans");
  const loan = loans.data?.active ?? loans.data?.history.find((l) => l.principal !== null);
  const documents = [
    {
      name: "Member Certificate",
      detail: "Proof that you are a registered member, with your member number and join date.",
      icon: Award,
      path: "/me/documents/member-certificate.pdf",
    },
    {
      name: "Savings Statement",
      detail: "Every deposit and withdrawal with your running balance, and totals in and out.",
      icon: FileText,
      path: "/me/documents/savings-statement.pdf",
    },
    {
      name: "Loan Agreement",
      detail: loan
        ? `Terms and repayment schedule of loan ${loan.reference}, with signature lines.`
        : "Available once a loan has been approved for you.",
      icon: FileSignature,
      path: loan ? `/me/documents/loan-agreement/${loan.id}.pdf` : null,
    },
  ];
  return (
    <Card className="p-6 space-y-4">
      <div>
        <div className="font-display font-semibold text-title tracking-title text-foreground">
          Documents
        </div>
        <p className="text-caption text-muted-foreground">
          Official PDFs from your cooperative, made with today's figures.
        </p>
      </div>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {documents.map((d) => (
          <li key={d.name} className="flex flex-wrap items-center gap-3 p-4">
            <div
              className={`grid size-10 shrink-0 place-items-center rounded-lg ${d.path ? "bg-secondary text-primary" : "bg-muted text-muted-foreground"}`}
            >
              <d.icon className="size-5" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-40">
              <div className="text-sm font-medium text-foreground">{d.name}</div>
              <p className="text-caption text-muted-foreground">{d.detail}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={!d.path}
              aria-label={`Download ${d.name}`}
              onClick={() => d.path && void download(d.path)}
            >
              <Download className="size-4" /> PDF
            </Button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Field({ label, ...props }: React.ComponentProps<typeof Input> & { label: string }) {
  return (
    <div>
      <Label className="text-foreground" htmlFor={props.name ?? label}>
        {label}
      </Label>
      <Input id={props.name ?? label} className="mt-2" {...props} />
    </div>
  );
}
