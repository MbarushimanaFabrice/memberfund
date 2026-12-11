import { useQuery } from "@tanstack/react-query";
import { LogOut, Monitor, Smartphone, Tablet } from "lucide-react";
import { Load } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { api, ApiError } from "@/lib/api/client";
import { useAction, useApi } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Session = {
  id: string;
  current: boolean;
  device: { type: string; browser: string; os: string };
  ip: string | null;
  signedInAt: string;
  lastActiveAt: string;
  remembered: boolean;
  expiresAt: string;
};

/** Read by the sign-in page to say why the person was signed out. */
export const SESSION_ENDED_KEY = "memberfund-session-ended";

/**
 * Asks the server every few seconds (and whenever the tab comes back into view) whether this
 * session is still valid. When it was ended from another device the request is refused, the
 * client clears the session and the guard sends the person to the sign-in page: no reload.
 */
export function useSessionWatch() {
  const auth = useAuth();
  useQuery({
    queryKey: ["session-check"],
    queryFn: async () => {
      try {
        return await api.get<{ active: boolean }>("/me/sessions/check");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401)
          sessionStorage.setItem(SESSION_ENDED_KEY, "1");
        throw error;
      }
    },
    enabled: auth.status === "authenticated",
    refetchInterval: 15_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: "always",
    retry: false,
  });
}

const ago = (iso: string) => {
  const minutes = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDateTime(iso);
};

function DeviceIcon({ type, className }: { type: string; className?: string }) {
  const Icon = /mobile|phone/i.test(type) ? Smartphone : /tablet/i.test(type) ? Tablet : Monitor;
  return <Icon className={className} aria-hidden="true" />;
}

/** Every device signed in to this account, with a way to sign any of them out. */
export function ActiveSessions() {
  const query = useApi<Session[]>("/me/sessions", undefined, { refetchInterval: 30_000 });
  const end = useAction((id: string) => api.del(`/me/sessions/${id}`), {
    success: "Device signed out",
  });
  const endOthers = useAction(() => api.post<{ ended: number }>("/me/sessions/end-others"), {
    success: "Signed out of all other devices",
  });
  return (
    <Load query={query} rows={2}>
      {(sessions) => {
        const others = sessions.filter((s) => !s.current).length;
        return (
          <div className="space-y-3">
            <ul className="divide-y divide-border rounded-xl border border-border">
              {sessions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center gap-3 p-3">
                  <div
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      s.current ? "bg-secondary text-primary" : "bg-muted text-muted-foreground",
                    )}
                  >
                    <DeviceIcon type={s.device.type} className="size-4" />
                  </div>
                  <div className="flex-1 min-w-48">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-foreground">
                      {s.device.browser} on {s.device.os}
                      {s.current && (
                        <span className="rounded-full bg-success-soft px-2 py-0.5 text-xs font-medium text-success">
                          This device
                        </span>
                      )}
                    </div>
                    <p className="text-caption text-muted-foreground">
                      {s.device.type}
                      {s.ip ? ` · ${s.ip}` : ""} · Signed in {formatDateTime(s.signedInAt)} · Active{" "}
                      {s.current ? "now" : ago(s.lastActiveAt)}
                    </p>
                  </div>
                  {!s.current && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={end.isPending}
                      onClick={() =>
                        window.confirm(`Sign out ${s.device.browser} on ${s.device.os}?`) &&
                        end.mutate(s.id)
                      }
                    >
                      <LogOut className="size-4" /> Log out
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-caption text-muted-foreground">
                {others === 0
                  ? "No other device is signed in."
                  : "A device you sign out is logged out within seconds, even if it is open."}
              </p>
              {others > 0 && (
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={endOthers.isPending}
                  onClick={() =>
                    window.confirm(
                      `Sign out ${others} other ${others === 1 ? "device" : "devices"}?`,
                    ) && endOthers.mutate()
                  }
                >
                  Log out all other devices
                </Button>
              )}
            </div>
          </div>
        );
      }}
    </Load>
  );
}
