import { useQuery } from "@tanstack/react-query";
import { Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { api } from "@/lib/api/client";
import type { MaintenanceNotice } from "@/lib/api/types";
import { cn } from "@/lib/utils";

/** Maintenance under way or still to come. Checked every few minutes so a new notice shows up. */
export function useMaintenance() {
  const query = useQuery({
    // Under "api" so the refresh after any change (such as announcing one) reloads it too.
    queryKey: ["api", "maintenance-notices"],
    queryFn: () => api.get<MaintenanceNotice[]>("/public/maintenance", undefined, { auth: false }),
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
  });
  return query.data ?? [];
}

const day = (d: Date) =>
  d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const time = (d: Date) =>
  d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "Sat 12 Dec 2026, 22:00 – 23:30", or both dates when it runs past midnight. In the viewer's time. */
export function formatWindow(startsAt: string, endsAt: string) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  return start.toDateString() === end.toDateString()
    ? `${day(start)}, ${time(start)} – ${time(end)}`
    : `${day(start)}, ${time(start)} – ${day(end)}, ${time(end)}`;
}

const heading = (m: MaintenanceNotice) =>
  m.status === "in_progress" ? "Maintenance in progress" : "Scheduled maintenance";

/** A card for the sign-in page. */
export function MaintenanceNoticeCard({ className }: { className?: string }) {
  const items = useMaintenance();
  if (items.length === 0) return null;
  return (
    <div className={cn("space-y-2", className)}>
      {items.map((m) => (
        <div
          key={m.id}
          role="status"
          className="flex gap-3 rounded-xl border border-warning/30 bg-warning-soft p-4 text-left"
        >
          <Wrench className="size-4 shrink-0 mt-0.5 text-warning" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-semibold text-foreground">
              {heading(m)}: {m.title}
            </p>
            <p className="text-caption font-medium text-warning">
              {formatWindow(m.startsAt, m.endsAt)}
            </p>
            <p className="text-caption text-body whitespace-pre-line">{m.message}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const SEEN_KEY = "memberfund-maintenance-seen";

function readSeen(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]");
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

function MaintenanceDialog({
  notice,
  open,
  onClose,
}: {
  notice: MaintenanceNotice | undefined;
  open: boolean;
  onClose: () => void;
}) {
  if (!notice) return null;
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 grid size-10 place-items-center rounded-full bg-warning-soft text-warning">
            <Wrench className="size-5" aria-hidden="true" />
          </div>
          <DialogTitle>
            {heading(notice)}: {notice.title}
          </DialogTitle>
          <DialogDescription className="font-medium text-warning">
            {formatWindow(notice.startsAt, notice.endsAt)}
          </DialogDescription>
        </DialogHeader>
        <p className="text-sm text-body whitespace-pre-line">{notice.message}</p>
        <p className="text-caption text-muted-foreground">
          MemberFund may be unavailable during this time. Please save your work before it starts.
        </p>
        <DialogFooter>
          <Button onClick={onClose}>Got it</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * In the dashboard: a strip under the top bar while maintenance is planned, and a pop-up the first
 * time someone signs in after it was announced. "Got it" is remembered per announcement.
 */
export function useMaintenanceAlerts({ popup }: { popup: boolean }) {
  const items = useMaintenance();
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!popup || openId) return;
    const seen = readSeen();
    const unseen = items.find((m) => !seen.includes(m.id));
    if (unseen) setOpenId(unseen.id);
  }, [items, popup, openId]);

  function close() {
    if (openId) {
      // Keep only ids still shown, so the list never grows.
      const live = new Set(items.map((m) => m.id));
      const seen = readSeen().filter((id) => live.has(id) && id !== openId);
      localStorage.setItem(SEEN_KEY, JSON.stringify([...seen, openId]));
    }
    setOpenId(null);
  }

  const first = items[0];
  const banner = first ? (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-warning/30 bg-warning-soft px-4 md:px-7 py-2 text-caption text-warning"
    >
      <Wrench className="size-4 shrink-0" aria-hidden="true" />
      <span className="font-semibold">{heading(first)}</span>
      <span className="text-foreground min-w-0">
        {first.title} · {formatWindow(first.startsAt, first.endsAt)}
      </span>
      {items.length > 1 && <span>+{items.length - 1} more</span>}
      <button
        type="button"
        className="ml-auto font-semibold underline underline-offset-2"
        onClick={() => setOpenId(first.id)}
      >
        Details
      </button>
    </div>
  ) : null;

  const dialog = (
    <MaintenanceDialog
      notice={items.find((m) => m.id === openId)}
      open={openId !== null}
      onClose={close}
    />
  );

  return { banner, dialog };
}
