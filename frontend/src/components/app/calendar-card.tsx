import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useState } from "react";
import { CheckField, FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { useAction, useApi, useToday } from "@/lib/api/hooks";
import type { CalendarEvent } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { formatDate } from "@/lib/format";

const DOT: Record<string, string> = {
  meeting: "bg-success",
  loan_due: "bg-info",
  dividend: "bg-accent",
  other: "bg-muted-foreground",
};

const pad = (n: number) => String(n).padStart(2, "0");

export function CalendarCard() {
  const can = useCan();
  const today = useToday();
  const [offset, setOffset] = useState(0);
  const first = new Date(
    Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1 + offset, 1),
  );
  const year = first.getUTCFullYear();
  const month = first.getUTCMonth();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const prefix = `${year}-${pad(month + 1)}`;
  const events = useApi<CalendarEvent[]>("/coop/events", {
    from: `${prefix}-01`,
    to: `${prefix}-${pad(days)}`,
  });
  const remove = useAction((id: string) => api.del(`/coop/events/${id}`), {
    success: "Event removed",
  });
  const list = events.data ?? [];

  return (
    <Card className="p-5 xl:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <span className="grid place-items-center size-8 rounded-lg bg-secondary text-primary">
            <CalendarIcon className="size-4" />
          </span>
          <div className="font-semibold text-title tracking-title text-foreground">Calendar</div>
        </div>
        <div className="flex items-center gap-3 text-caption text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-success" /> Meeting
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-info" /> Loan due
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-accent" /> Dividend
          </span>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setOffset(offset - 1)}
              className="p-1 rounded-lg hover:bg-muted text-muted-foreground"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="text-sm font-semibold text-foreground">
              {first.toLocaleDateString("en-GB", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setOffset(offset + 1)}
              className="p-1 rounded-lg hover:bg-muted text-muted-foreground"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 text-center text-caption text-muted-foreground mb-1">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
              <div key={idx} className="py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-xs">
            {Array.from({ length: first.getUTCDay() }, (_, i) => (
              <div key={`gap-${i}`} />
            ))}
            {Array.from({ length: days }, (_, i) => {
              const date = `${prefix}-${pad(i + 1)}`;
              const found = list.filter((e) => e.date.slice(0, 10) === date);
              return (
                <div
                  key={date}
                  title={found.map((e) => e.title).join(", ") || undefined}
                  className={`py-1.5 rounded-lg flex flex-col items-center justify-center ${
                    date === today
                      ? "border-2 border-primary font-semibold text-primary bg-secondary/40"
                      : "text-body hover:bg-muted"
                  }`}
                >
                  <span>{i + 1}</span>
                  <span
                    className={`mt-0.5 size-1.5 rounded-full ${found[0] ? DOT[found[0].type] : "opacity-0"}`}
                  />
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-col justify-between border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-5">
          <div>
            <div className="text-xs font-semibold text-foreground mb-3">Activity Details</div>
            {list.length === 0 && (
              <p className="text-xs text-muted-foreground">Nothing scheduled this month.</p>
            )}
            <ul className="space-y-3 text-xs max-h-56 overflow-y-auto">
              {list.map((e, i) => (
                <li key={e.id ?? `${e.date}-${i}`} className="flex items-start gap-2.5">
                  <span className={`mt-1 size-2 rounded-full shrink-0 ${DOT[e.type]}`} />
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{e.title}</div>
                    <div className="text-caption text-muted-foreground">
                      {formatDate(e.date.slice(0, 10))}
                    </div>
                  </div>
                  {e.id && !e.derived && can("settings.manage") && (
                    <button
                      aria-label={`Remove ${e.title}`}
                      onClick={() => remove.mutate(e.id!)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
          {can("settings.manage") && (
            <FormDialog
              title="New event"
              trigger={
                <Button variant="outline" size="sm" className="w-full mt-4">
                  <Plus className="size-3.5" /> Add new
                </Button>
              }
              submitLabel="Add event"
              success="Event added"
              onSubmit={(data) => {
                const time = field(data, "time");
                const date = field(data, "date")!;
                return api.post("/coop/events", {
                  type: field(data, "type"),
                  title: field(data, "title"),
                  description: field(data, "description"),
                  startsAt: new Date(`${date}T${time ?? "00:00"}`).toISOString(),
                  allDay: data.get("allDay") === "on" || !time,
                });
              }}
            >
              <SelectField label="Type" name="type">
                <option value="meeting">Meeting</option>
                <option value="dividend">Dividend</option>
                <option value="loan_due">Loan due</option>
                <option value="other">Other</option>
              </SelectField>
              <TextField label="Title" name="title" required minLength={2} />
              <TextField label="Date" name="date" type="date" required defaultValue={today} />
              <TextField label="Time (optional)" name="time" type="time" />
              <TextField label="Description (optional)" name="description" />
              <CheckField label="All day" name="allDay" />
            </FormDialog>
          )}
        </div>
      </div>
    </Card>
  );
}
