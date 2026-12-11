import { Monitor, Smartphone, Tablet, Terminal } from "lucide-react";
import { useState } from "react";
import { Load } from "@/components/app/states";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { usePaged } from "@/lib/api/hooks";
import type { ActivityEntry } from "@/lib/api/types";
import { formatDateTime, label } from "@/lib/format";

const ICONS = { Desktop: Monitor, Mobile: Smartphone, Tablet, Script: Terminal, Unknown: Monitor };

/** Actions and sign-ins with the device they came from. */
export function ActivityLog({
  path,
  title,
  showUser = false,
  categories,
}: {
  path: "/me/activity" | "/coop/activity" | "/platform/activity";
  title: string;
  showUser?: boolean;
  categories: string[];
}) {
  const [filters, setFilters] = useState({ category: "", result: "", from: "", to: "" });
  const [page, setPage] = useState(1);
  const logs = usePaged<ActivityEntry>(path, { ...filters, page, pageSize: 10 });
  const set = (key: keyof typeof filters) => (e: { target: { value: string } }) => {
    setFilters({ ...filters, [key]: e.target.value });
    setPage(1);
  };
  const select = "h-9 rounded-md border bg-background px-3 text-sm";

  return (
    <div className="space-y-3">
      <Card className="p-3 flex items-center gap-3 flex-wrap">
        <select
          aria-label="Category"
          className={select}
          value={filters.category}
          onChange={set("category")}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {label(c)}
            </option>
          ))}
        </select>
        <select
          aria-label="Result"
          className={select}
          value={filters.result}
          onChange={set("result")}
        >
          <option value="">Any result</option>
          <option value="success">Successful</option>
          <option value="failed">Failed</option>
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
            <DataTable title={title} server={{ ...meta, onPageChange: setPage }}>
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Date and time</th>
                    {showUser && <th className="text-left">User</th>}
                    <th className="text-left">Activity</th>
                    <th className="text-left">Result</th>
                    <th className="text-left">Device</th>
                    <th className="text-left">Browser and system</th>
                    <th className="text-left">IP address</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((l) => {
                    const Icon = ICONS[l.deviceType] ?? Monitor;
                    return (
                      <tr key={l.id}>
                        <td className="text-muted-foreground">{formatDateTime(l.createdAt)}</td>
                        {showUser && (
                          <td className="font-medium text-foreground">{l.actor.label}</td>
                        )}
                        <td className="text-foreground">{l.title}</td>
                        <td>
                          <StatusBadge>{l.success ? "success" : "failed"}</StatusBadge>
                        </td>
                        <td>
                          <span className="inline-flex items-center gap-1.5">
                            <Icon className="size-4 text-muted-foreground" /> {l.deviceType}
                          </span>
                        </td>
                        <td className="text-muted-foreground">
                          {l.browser} · {l.os}
                        </td>
                        <td className="text-muted-foreground font-mono text-xs">{l.ip ?? "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </DataTable>
          </Card>
        )}
      </Load>
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (value: T) => void;
  options: [T, string][];
}) {
  return (
    <div className="flex gap-1 border-b border-border" role="tablist">
      {options.map(([id, text]) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`px-4 py-2 text-sm border-b-2 ${value === id ? "border-primary text-foreground font-medium" : "border-transparent text-muted-foreground"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}
