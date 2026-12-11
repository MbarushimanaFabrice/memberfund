import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Load } from "@/components/app/states";
import { DataTable } from "@/components/dashboard/DataTable";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api/client";
import { selectClass } from "@/components/app/forms";
import { useAction, useApi, useDebounced, usePaged } from "@/lib/api/hooks";
import { useSession } from "@/lib/auth/session";
import { formatDate, label } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/platform/users")({
  // ?cooperativeId=… opens the list filtered to one cooperative (linked from Cooperatives).
  validateSearch: (search: Record<string, unknown>): { cooperativeId?: string } => ({
    cooperativeId: typeof search.cooperativeId === "string" ? search.cooperativeId : undefined,
  }),
  head: () => pageHead("Platform Users", "All user accounts."),
  component: UsersPage,
});

type User = {
  id: string;
  fullName: string;
  email: string | null;
  status: "active" | "disabled";
  isPlatformAdmin: boolean;
  createdAt: string;
  membershipCount: number;
  cooperatives: { id: string; name: string; role: string; status: string }[];
};

type CoopOption = { id: string; name: string; status: string };

function UsersPage() {
  const me = useSession().user.id;
  const { cooperativeId = "" } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const coops = useApi<CoopOption[]>("/platform/cooperatives/options", undefined, {
    staleTime: 5 * 60_000,
  });
  const list = usePaged<User>("/platform/users", {
    q: useDebounced(q.trim()),
    cooperativeId,
    page,
    pageSize: 10,
  });
  const chosen = coops.data?.find((c) => c.id === cooperativeId);
  const filterBy = (id: string) => {
    setPage(1);
    void navigate({ search: id ? { cooperativeId: id } : {}, replace: true });
  };
  const set = useAction(
    ({ id, status }: { id: string; status: User["status"] }) =>
      api.patch(`/platform/users/${id}`, { status }),
    { success: "Account updated" },
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        description={chosen ? `People in ${chosen.name}.` : "Every account on the platform."}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Input
          aria-label="Search users"
          placeholder="Search by name or email…"
          className="flex-1 min-w-56 max-w-sm bg-card"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Cooperative"
          className={`${selectClass} bg-card min-w-0 flex-1 sm:flex-none sm:w-64`}
          value={cooperativeId}
          onChange={(e) => filterBy(e.target.value)}
        >
          <option value="">All cooperatives</option>
          {coops.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
              {c.status === "active" ? "" : ` (${label(c.status)})`}
            </option>
          ))}
        </select>
        {cooperativeId && (
          <Button variant="ghost" size="sm" onClick={() => filterBy("")}>
            Clear filter
          </Button>
        )}
      </div>
      <Load query={list}>
        {({ data, meta }) => (
          <Card className="p-0 overflow-hidden">
            <DataTable
              title={chosen ? `Users in ${chosen.name}` : "Users"}
              server={{ ...meta, onPageChange: setPage }}
            >
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="text-left">Name</th>
                    <th className="text-left">Email</th>
                    <th className="text-left">Cooperatives</th>
                    <th className="text-left">Joined</th>
                    <th className="text-left">Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.map((u) => (
                    <tr key={u.id}>
                      <td className="font-medium text-foreground !whitespace-normal min-w-32">
                        {u.fullName}
                        {u.isPlatformAdmin ? " (platform)" : ""}
                      </td>
                      <td className="!whitespace-normal break-all min-w-32">{u.email ?? "—"}</td>
                      <td>
                        {u.cooperatives.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <ul className="space-y-1">
                            {u.cooperatives.map((c) => (
                              <li key={c.id} className="flex flex-wrap items-center gap-x-2">
                                <button
                                  type="button"
                                  className="font-medium text-foreground hover:text-primary hover:underline text-left"
                                  title={`Show users in ${c.name}`}
                                  onClick={() => filterBy(c.id)}
                                >
                                  {c.name}
                                </button>
                                <span className="text-caption text-muted-foreground">
                                  {c.role}
                                  {c.status === "active" ? "" : ` · ${label(c.status)}`}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </td>
                      <td className="text-muted-foreground">{formatDate(u.createdAt)}</td>
                      <td>
                        <StatusBadge>{u.status}</StatusBadge>
                      </td>
                      <td className="text-right">
                        {u.id !== me && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={set.isPending}
                            onClick={() =>
                              window.confirm(
                                `${u.status === "active" ? "Disable" : "Enable"} ${u.fullName}?`,
                              ) &&
                              set.mutate({
                                id: u.id,
                                status: u.status === "active" ? "disabled" : "active",
                              })
                            }
                          >
                            {u.status === "active" ? "Disable" : "Enable"}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </DataTable>
          </Card>
        )}
      </Load>
    </div>
  );
}
