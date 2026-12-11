import { BellOff, Mail, ShieldCheck } from "lucide-react";
import { useId } from "react";
import { Load } from "@/components/app/states";
import { Switch } from "@/components/ui/switch";
import { api } from "@/lib/api/client";
import { useAction, useApi } from "@/lib/api/hooks";
import { cn } from "@/lib/utils";

type EmailSettings = { enabled: boolean };

/** The person's notification emails, on or off, in every cooperative and portal. */
export function useEmailSettings() {
  const query = useApi<EmailSettings>("/me/email-settings");
  const save = useAction((enabled: boolean) => api.put("/me/email-settings", { enabled }), {
    success: "Email notifications updated",
  });
  return { query, save, enabled: query.data?.enabled ?? true };
}

/** The switch with what it does and what it never stops. */
export function EmailNotificationsSwitch({ className }: { className?: string }) {
  const { query, save } = useEmailSettings();
  const id = useId();
  return (
    <Load query={query} rows={1}>
      {({ enabled }) => (
        <div className={cn("space-y-3", className)}>
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "grid size-9 shrink-0 place-items-center rounded-lg",
                enabled ? "bg-secondary text-primary" : "bg-muted text-muted-foreground",
              )}
            >
              {enabled ? <Mail className="size-4" /> : <BellOff className="size-4" />}
            </div>
            <div className="flex-1 min-w-0">
              <label htmlFor={id} className="text-sm font-medium text-foreground">
                Email notifications
              </label>
              <p className="text-caption text-muted-foreground">
                {enabled
                  ? "On: you get emails about money, loans, dividends, maintenance and actions you take."
                  : "Off: you only see notifications in the bell inside MemberFund."}
              </p>
            </div>
            <Switch
              id={id}
              checked={enabled}
              disabled={save.isPending}
              onCheckedChange={(checked) => save.mutate(checked)}
            />
          </div>
          <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-caption text-muted-foreground">
            <ShieldCheck className="size-4 shrink-0 mt-px" aria-hidden="true" />
            Security emails are always sent: email verification, password resets, sign-in alerts and
            decisions about your account.
          </p>
        </div>
      )}
    </Load>
  );
}
