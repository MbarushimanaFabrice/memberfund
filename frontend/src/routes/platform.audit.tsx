import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ActivityLog, Tabs } from "@/components/app/activity-log";
import { Load } from "@/components/app/states";
import { DataTable } from "@/components/dashboard/DataTable";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { usePaged } from "@/lib/api/hooks";
import type { AuditEntry } from "@/lib/api/types";
import { formatDateTime, label } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/platform/audit")({
  head: () => pageHead("Platform Audit Log", "Platform-level actions."),
  component: AuditPage,
});

function AuditPage() {
  const [section, setSection] = useState<"activity" | "changes">("activity");
  const [page, setPage] = useState(1);
  const logs = usePaged<AuditEntry>("/platform/audit-logs", { page, pageSize: 15 });
  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Log"
        description="Platform-level actions. Cooperative financial records stay private."
      />
      <Tabs
        value={section}
        onChange={setSection}
        options={[
          ["activity", "Sign-ins and platform activity"],
          ["changes", "Platform changes"],
        ]}
      />
      {section === "activity" ? (
        <ActivityLog
          path="/platform/activity"
          title="Activity"
          showUser
          categories={["security", "platform"]}
        />
      ) : (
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
                      <th className="text-left">Change</th>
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
                          className="font-mono text-xs max-w-md truncate"
                          title={JSON.stringify(l.newValues) ?? ""}
                        >
                          {l.newValues ? JSON.stringify(l.newValues) : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataTable>
            </Card>
          )}
        </Load>
      )}
    </div>
  );
}
