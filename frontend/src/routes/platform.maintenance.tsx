import { createFileRoute } from "@tanstack/react-router";
import { Plus, Wrench } from "lucide-react";
import { useId, useState } from "react";
import { formatWindow } from "@/components/app/maintenance";
import { CheckField, FormDialog, TextField, field } from "@/components/app/forms";
import { Pager } from "@/components/app/pager";
import { Empty, Load } from "@/components/app/states";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api/client";
import { usePaged } from "@/lib/api/hooks";
import type { MaintenanceAnnouncement } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/platform/maintenance")({
  head: () => pageHead("Maintenance", "Announce planned downtime to every user."),
  component: MaintenancePage,
});

function MaintenancePage() {
  const [page, setPage] = useState(1);
  const list = usePaged<MaintenanceAnnouncement>("/platform/maintenance", { page, pageSize: 10 });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Maintenance"
        description="Announce planned downtime. Users see it on the sign-in page, in a pop-up and at the top of every dashboard."
      >
        <MaintenanceForm />
      </PageHeader>
      <Load query={list}>
        {({ data, meta }) => (
          <div className="space-y-3">
            {data.length === 0 && (
              <Card className="p-4">
                <Empty>No maintenance announced yet.</Empty>
              </Card>
            )}
            {data.map((m) => (
              <Card key={m.id} className="p-5 space-y-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-warning-soft text-warning">
                    <Wrench className="size-4" aria-hidden="true" />
                  </div>
                  <div className="flex-1 min-w-48">
                    <div className="font-semibold text-title tracking-title text-foreground">
                      {m.title}
                    </div>
                    <div className="text-sm text-foreground">
                      {formatWindow(m.startsAt, m.endsAt)}
                    </div>
                  </div>
                  <StatusBadge>{m.status}</StatusBadge>
                </div>
                <p className="text-sm text-body whitespace-pre-line">{m.message}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-caption text-muted-foreground flex-1 min-w-48">
                    {m.emailedAt
                      ? `Emailed to users ${formatDateTime(m.emailedAt)}`
                      : m.notifyByEmail
                        ? "Email to users is on its way"
                        : "No email sent"}
                    {m.cancelledAt ? ` · Cancelled ${formatDateTime(m.cancelledAt)}` : ""}
                  </span>
                  {(m.status === "upcoming" || m.status === "in_progress") && (
                    <>
                      <MaintenanceForm announcement={m} />
                      <CancelMaintenance announcement={m} />
                    </>
                  )}
                </div>
              </Card>
            ))}
            <Pager meta={meta} onPage={setPage} />
          </div>
        )}
      </Load>
    </div>
  );
}

/** "YYYY-MM-DDTHH:mm" in the browser's time, for a datetime-local input. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const toIso = (local: string) => new Date(local).toISOString();

function MaintenanceForm({ announcement }: { announcement?: MaintenanceAnnouncement }) {
  const messageId = useId();
  const editing = announcement !== undefined;
  return (
    <FormDialog
      title={editing ? "Edit maintenance" : "Announce maintenance"}
      description={
        editing
          ? "If you change the time and email is on, every user is emailed the new time."
          : "Times are in your own time zone. Users see them in theirs."
      }
      trigger={
        editing ? (
          <Button variant="outline" size="sm">
            Edit
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" /> Announce maintenance
          </Button>
        )
      }
      submitLabel={editing ? "Save" : "Announce"}
      success={editing ? "Maintenance updated" : "Maintenance announced"}
      onSubmit={(data) => {
        const starts = field(data, "startsAt");
        const ends = field(data, "endsAt");
        if (!starts || !ends) throw new Error("Enter when it starts and ends.");
        const body = {
          title: field(data, "title"),
          message: field(data, "message"),
          startsAt: toIso(starts),
          endsAt: toIso(ends),
          notifyByEmail: data.get("notifyByEmail") === "on",
        };
        return editing
          ? api.patch(`/platform/maintenance/${announcement.id}`, body)
          : api.post("/platform/maintenance", body);
      }}
    >
      <TextField
        label="Title"
        name="title"
        required
        minLength={3}
        maxLength={120}
        placeholder="Database upgrade"
        defaultValue={announcement?.title}
      />
      <div>
        <Label htmlFor={messageId}>Message to users</Label>
        <Textarea
          id={messageId}
          name="message"
          required
          minLength={5}
          maxLength={1000}
          rows={4}
          className="mt-1"
          placeholder="MemberFund will be unavailable while we upgrade the database. Your data is safe."
          defaultValue={announcement?.message}
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <TextField
          label="Starts"
          name="startsAt"
          type="datetime-local"
          required
          defaultValue={announcement ? toLocalInput(announcement.startsAt) : undefined}
        />
        <TextField
          label="Ends"
          name="endsAt"
          type="datetime-local"
          required
          defaultValue={announcement ? toLocalInput(announcement.endsAt) : undefined}
        />
      </div>
      <CheckField
        label="Email every active user"
        name="notifyByEmail"
        defaultChecked={announcement?.notifyByEmail ?? true}
      />
    </FormDialog>
  );
}

function CancelMaintenance({ announcement }: { announcement: MaintenanceAnnouncement }) {
  return (
    <FormDialog
      title="Cancel this maintenance?"
      description={
        announcement.emailedAt
          ? "It disappears for every user, and everyone who was emailed is told it is cancelled."
          : "It disappears for every user."
      }
      trigger={
        <Button variant="destructive" size="sm">
          Cancel maintenance
        </Button>
      }
      destructive
      submitLabel="Cancel maintenance"
      success="Maintenance cancelled"
      onSubmit={() => api.post(`/platform/maintenance/${announcement.id}/cancel`)}
    />
  );
}
