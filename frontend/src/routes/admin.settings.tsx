import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { Upload, Trash2, Download } from "lucide-react";
import { toast } from "sonner";
import { FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { EmailNotificationsSwitch } from "@/components/app/email-settings";
import { PlanSection } from "@/components/app/plan-settings";
import { ActiveSessions } from "@/components/app/sessions";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { api, ApiError, errorMessage } from "@/lib/api/client";
import { useAction, useApi, useCoopSettings, useRefresh } from "@/lib/api/hooks";
import type { CoopNotifications, CoopSettings } from "@/lib/api/types";
import { reloadSession, useCan, useSession } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { initials, label } from "@/lib/format";

export const Route = createFileRoute("/admin/settings")({
  head: () =>
    pageHead(
      "Cooperative Settings",
      "Manage cooperative profile, branding, and notification preferences.",
    ),
  component: SettingsPage,
});

const EVENTS: [keyof CoopNotifications, string][] = [
  ["memberJoined", "New member joined"],
  ["loanApproved", "Loan approved"],
  ["overduePayment", "Overdue payment"],
  ["dividendDistributed", "Dividend distributed"],
];

const COLORS = ["#0f766e", "#2563eb", "#7c3aed", "#dc2626", "#d97706"];
const MONTHS = Array.from({ length: 12 }, (_, i) =>
  new Date(Date.UTC(2000, i, 1)).toLocaleString("en", { month: "long", timeZone: "UTC" }),
);

function SettingsPage() {
  const settings = useCoopSettings();
  const can = useCan();
  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Cooperative Settings"
        description="Profile, branding and notification preferences."
      />
      <Load query={settings}>
        {(data) => (
          <>
            <General key={data.version} settings={data} />
            {can("settings.manage") && <PlanSection />}
            <Branding settings={data} />
            <Notifications />
            <Card className="p-6 space-y-3">
              <div>
                <div className="font-display font-semibold text-title tracking-title">
                  Your email notifications
                </div>
                <p className="text-caption text-muted-foreground">
                  Just for you, in every cooperative and dashboard you use.
                </p>
              </div>
              <EmailNotificationsSwitch />
            </Card>
            <Card className="p-6 space-y-3">
              <div>
                <div className="font-display font-semibold text-title tracking-title">
                  Active sessions
                </div>
                <p className="text-caption text-muted-foreground">
                  Devices signed in to your account. Sign out any you don't recognise.
                </p>
              </div>
              <ActiveSessions />
            </Card>
            <DangerZone settings={data} />
          </>
        )}
      </Load>
    </div>
  );
}

function General({ settings }: { settings: CoopSettings }) {
  const refresh = useRefresh();
  const [pending, setPending] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPending(true);
    try {
      await api.patch("/coop/settings", {
        name: field(data, "name"),
        registrationNumber: field(data, "registrationNumber") ?? null,
        location: field(data, "location"),
        phone: field(data, "phone") ?? null,
        email: field(data, "email") ?? null,
        description: field(data, "description") ?? null,
        currency: field(data, "currency"),
        fiscalYearStartMonth: Number(data.get("fiscalYearStartMonth")),
        version: settings.version,
      });
      toast.success("Settings saved");
      await refresh();
      await reloadSession();
    } catch (error) {
      toast.error(errorMessage(error));
      if (error instanceof ApiError && error.code === "VERSION_MISMATCH") await refresh();
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-6">
      <form onSubmit={save} className="space-y-4">
        <div className="font-display font-semibold text-title tracking-title">General</div>
        <p className="text-xs text-muted-foreground">
          {settings.plan.name} plan · {settings.usage.members}
          {settings.plan.maxMembers ? ` of ${settings.plan.maxMembers}` : ""} members ·{" "}
          {label(settings.type)}
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="Cooperative Name"
            name="name"
            required
            minLength={3}
            defaultValue={settings.name}
          />
          <TextField
            label="Registration Number"
            name="registrationNumber"
            defaultValue={settings.registrationNumber ?? ""}
          />
          <TextField
            label="Location"
            name="location"
            required
            defaultValue={settings.location ?? ""}
          />
          <TextField label="Phone" name="phone" defaultValue={settings.phone ?? ""} />
          <TextField label="Email" name="email" type="email" defaultValue={settings.email ?? ""} />
          <SelectField label="Currency" name="currency" defaultValue={settings.currency}>
            {[...new Set([settings.currency, "RWF", "KES", "UGX", "TZS", "USD", "EUR"])].map(
              (c) => (
                <option key={c}>{c}</option>
              ),
            )}
          </SelectField>
          <SelectField
            label="Fiscal Year Start"
            name="fiscalYearStartMonth"
            defaultValue={settings.fiscalYearStartMonth}
          >
            {MONTHS.map((m, i) => (
              <option key={m} value={i + 1}>
                {m}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Description"
            name="description"
            maxLength={1000}
            defaultValue={settings.description ?? ""}
          />
        </div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save Changes"}
        </Button>
      </form>
    </Card>
  );
}

function Branding({ settings }: { settings: CoopSettings }) {
  const input = useRef<HTMLInputElement>(null);
  const logo = useAction(
    async (file: File) => {
      await api.upload("/coop/settings/logo", file);
      await reloadSession();
    },
    { success: "Logo updated" },
  );
  const color = useAction(
    async (primaryColor: string) => {
      await api.patch("/coop/settings/branding", { primaryColor });
      await reloadSession();
    },
    { success: "Colour updated" },
  );
  return (
    <Card className="p-6 space-y-4">
      <div className="font-display font-semibold text-title tracking-title">Branding</div>
      <div className="flex items-center gap-4">
        {settings.logoUrl ? (
          <img
            src={settings.logoUrl}
            alt="Cooperative logo"
            className="size-16 rounded-2xl object-cover"
          />
        ) : (
          <div className="size-16 rounded-2xl bg-primary text-primary-foreground grid place-items-center font-display font-semibold text-xl">
            {initials(settings.name)}
          </div>
        )}
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) logo.mutate(file);
            e.target.value = "";
          }}
        />
        <Button variant="outline" disabled={logo.isPending} onClick={() => input.current?.click()}>
          <Upload className="size-4" /> Upload Logo
        </Button>
      </div>
      <fieldset>
        <legend className="text-sm font-medium">Primary Color</legend>
        <div className="flex gap-2 mt-2 items-center">
          {COLORS.map((c) => (
            <button
              key={c}
              aria-label={`Use colour ${c}`}
              aria-pressed={settings.primaryColor?.toLowerCase() === c}
              disabled={color.isPending}
              onClick={() => color.mutate(c)}
              className={`h-9 w-9 rounded-md ring-2 ring-offset-2 ${settings.primaryColor?.toLowerCase() === c ? "ring-foreground" : "ring-transparent hover:ring-foreground/20"}`}
              style={{ background: c }}
            />
          ))}
          <input
            type="color"
            aria-label="Custom colour"
            defaultValue={settings.primaryColor ?? COLORS[0]}
            onBlur={(e) =>
              e.target.value !== (settings.primaryColor ?? COLORS[0]) &&
              color.mutate(e.target.value)
            }
            className="h-9 w-12 rounded-md border"
          />
        </div>
      </fieldset>
    </Card>
  );
}

function Notifications() {
  const query = useApi<CoopNotifications>("/coop/settings/notifications");
  const save = useAction(
    (next: CoopNotifications) => api.put("/coop/settings/notifications", next),
    { success: "Preferences saved" },
  );
  return (
    <Card className="p-6 space-y-3">
      <div>
        <div className="font-display font-semibold text-title tracking-title">
          Cooperative email notifications
        </div>
        <p className="text-caption text-muted-foreground">
          Which events this cooperative emails to its members and staff.
        </p>
      </div>
      <Load query={query} rows={2}>
        {(values) => {
          const allOn = EVENTS.every(([key]) => values[key]);
          const setAll = (on: boolean) =>
            save.mutate({
              memberJoined: on,
              loanApproved: on,
              overduePayment: on,
              dividendDistributed: on,
            });
          return (
            <>
              <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-4 py-3">
                <span>
                  <span className="block text-sm font-medium text-foreground">
                    All email notifications
                  </span>
                  <span className="block text-caption text-muted-foreground">
                    {allOn
                      ? "Every event below is emailed."
                      : EVENTS.some(([key]) => values[key])
                        ? "Some events are emailed."
                        : "No event emails are sent. Notifications still appear in the app."}
                  </span>
                </span>
                <Switch
                  aria-label="All email notifications"
                  checked={allOn}
                  disabled={save.isPending}
                  onCheckedChange={setAll}
                />
              </label>
              {EVENTS.map(([key, text]) => (
                <label
                  key={key}
                  className="flex items-center justify-between py-2 border-b last:border-0"
                >
                  <span className="text-sm">{text}</span>
                  <Switch
                    aria-label={text}
                    checked={values[key]}
                    disabled={save.isPending}
                    onCheckedChange={(checked) => save.mutate({ ...values, [key]: checked })}
                  />
                </label>
              ))}
              <p className="text-xs text-muted-foreground">SMS notifications are coming soon.</p>
            </>
          );
        }}
      </Load>
    </Card>
  );
}

function DangerZone({ settings }: { settings: CoopSettings }) {
  const session = useSession();
  const isAdmin = session.activeMembership?.role.systemKey === "admin";
  const deactivated = settings.status === "deactivated";
  const reactivate = useAction(
    async () => {
      await api.post("/coop/reactivate");
      await reloadSession();
    },
    { success: "Cooperative reactivated" },
  );
  return (
    <Card className="p-6 border-destructive/30 bg-destructive/5 space-y-4">
      <div className="font-display font-semibold text-title tracking-title text-destructive">
        Danger Zone
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-medium">Export All Data</div>
          <div className="text-xs text-muted-foreground">
            Download a full archive of your cooperative.
          </div>
        </div>
        <Button variant="outline" onClick={() => runExport("/coop/export-all")}>
          <Download className="h-4 w-4" /> Export
        </Button>
      </div>
      {isAdmin && (
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium">
              {deactivated ? "Reactivate" : "Deactivate"} Cooperative
            </div>
            <div className="text-xs text-muted-foreground">
              {deactivated
                ? "Resume normal operations."
                : "Stops all changes for every member. Reversible."}
            </div>
          </div>
          {deactivated ? (
            <Button disabled={reactivate.isPending} onClick={() => reactivate.mutate()}>
              Reactivate
            </Button>
          ) : (
            <FormDialog
              title="Deactivate cooperative?"
              description={`Type “${settings.name}” to confirm.`}
              trigger={
                <Button variant="destructive">
                  <Trash2 className="h-4 w-4" /> Deactivate
                </Button>
              }
              submitLabel="Deactivate"
              destructive
              success="Cooperative deactivated"
              onSubmit={async (data) => {
                await api.post("/coop/deactivate", {
                  confirmName: String(data.get("confirmName")),
                });
                await reloadSession();
              }}
            >
              <TextField label="Cooperative name" name="confirmName" required autoComplete="off" />
            </FormDialog>
          )}
        </div>
      )}
    </Card>
  );
}
