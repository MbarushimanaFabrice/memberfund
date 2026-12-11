import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download } from "lucide-react";
import { ActivityLog, Tabs } from "@/components/app/activity-log";
import { Load } from "@/components/app/states";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi, usePaged } from "@/lib/api/hooks";
import type { AuditEntry, UserRef } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { formatDateTime, label } from "@/lib/format";

export const Route = createFileRoute("/admin/audit")({
  head: () => pageHead("Audit Log", "Chronological audit trail of cooperative activity."),
  component: AuditPage,
});

const ACTIONS = [
  "CREATE",
  "UPDATE",
  "DELETE",
  "APPROVE",
  "REJECT",
  "REVERSE",
  "LOGIN",
  "EXPORT",
  "DISTRIBUTE",
];

const summary = (value: unknown) => {
  if (value === null || value === undefined) return "—";
  const text = JSON.stringify(value);
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
};

const CATEGORIES = ["security", "account", "money", "members", "cooperative", "documents"];

function AuditPage() {
  const [section, setSection] = useState<"activity" | "changes">("activity");
  const can = useCan();
  const [filters, setFilters] = useState({ actorId: "", action: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const actors = useApi<UserRef[]>("/coop/audit-logs/actors");
  const logs = usePaged<AuditEntry>("/coop/audit-logs", { ...filters, page, pageSize: 15 });
  const set = (key: keyof typeof filters) => (e: { target: { value: string } }) => {
    setFilters({ ...filters, [key]: e.target.value });
    setPage(1);
  };
  const select = "h-9 rounded-md border bg-background px-3 text-sm";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Log"
        description="Complete chronological record of cooperative activity."
      >
        {section === "changes" && can("reports.export") && (
          <Button
            variant="export"
            size="sm"
            onClick={() => runExport("/coop/audit-logs/export", { ...filters, format: "csv" })}
          >
            <Download className="size-4" /> Export CSV
          </Button>
        )}
      </PageHeader>

      <Tabs
        value={section}
        onChange={setSection}
        options={[
          ["activity", "Activity and sign-ins"],
          ["changes", "Data changes"],
        ]}
      />

      {section === "activity" && (
        <ActivityLog path="/coop/activity" title="Activity" showUser categories={CATEGORIES} />
      )}

      {section === "changes" && (
        <>
          <Card className="p-3 flex items-center gap-3 flex-wrap">
            <select
              aria-label="User"
              className={select}
              value={filters.actorId}
              onChange={set("actorId")}
            >
              <option value="">All users</option>
              {actors.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.fullName}
                </option>
              ))}
            </select>
            <select
              aria-label="Action"
              className={select}
              value={filters.action}
              onChange={set("action")}
            >
              <option value="">All actions</option>
              {ACTIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            <Input
              type="date"
              aria-label="From date"
              className="w-auto"
              value={filters.from}
              onChange={set("from")}
            />
            <Input
              type="date"
              aria-label="To date"
              className="w-auto"
              value={filters.to}
              onChange={set("to")}
            />
          </Card>

          <Load query={logs}>
            {({ data, meta }) => (
              <Card className="p-0 overflow-hidden">
                <DataTable title="Audit Trail" server={{ ...meta, onPageChange: setPage }}>
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left">Timestamp</th>
                        <th className="text-left">User</th>
                        <th className="text-left">Action</th>
                        <th className="text-left">Resource</th>
                        <th className="text-left">Old</th>
                        <th className="text-left">New</th>
                        <th className="text-left">IP</th>
                        <th className="text-left">Device</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((l) => (
                        <tr key={l.id}>
                          <td className="text-muted-foreground font-mono text-xs">
                            {formatDateTime(l.createdAt)}
                          </td>
                          <td className="font-medium text-foreground">{l.actor.label}</td>
                          <td>
                            <StatusBadge>{l.action}</StatusBadge>
                          </td>
                          <td>{label(l.resourceType)}</td>
                          <td
                            className="text-muted-foreground font-mono text-xs"
                            title={JSON.stringify(l.oldValues) ?? ""}
                          >
                            {summary(l.oldValues)}
                          </td>
                          <td
                            className="font-mono text-xs"
                            title={JSON.stringify(l.newValues) ?? ""}
                          >
                            {summary(l.newValues)}
                          </td>
                          <td className="text-muted-foreground font-mono text-xs">{l.ip ?? "—"}</td>
                          <td className="text-muted-foreground text-xs">{l.device}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </DataTable>
              </Card>
            )}
          </Load>
        </>
      )}
    </div>
  );
}
