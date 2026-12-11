import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, LayoutGrid, List as ListIcon } from "lucide-react";
import { InviteLinks, JoinRequests, useJoinRequestCount } from "@/components/app/joining";
import {
  AddMemberDialog,
  ImportMembersDialog,
  RoleOptions,
  useRoles,
} from "@/components/app/member-dialogs";
import { MemberDrawer } from "@/components/app/member-drawer";
import { Pager } from "@/components/app/pager";
import { Empty, Load } from "@/components/app/states";
import { UserAvatar } from "@/components/app/user-avatar";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounced, useMoney, usePaged } from "@/lib/api/hooks";
import type { Member } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";

export const Route = createFileRoute("/admin/members")({
  head: () => pageHead("Members", "Manage cooperative members, roles, shares, and balances."),
  component: MembersPage,
});

type Section = "members" | "requests" | "links";

function MembersPage() {
  const can = useCan();
  const money = useMoney();
  const roles = useRoles();
  const requestCount = useJoinRequestCount();
  const [section, setSection] = useState<Section>("members");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [q, setQ] = useState("");
  const [roleId, setRoleId] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const search = useDebounced(q.trim());
  const members = usePaged<Member>("/coop/members", {
    q: search,
    roleId,
    status,
    page,
    pageSize: 12,
  });
  const filter = (set: (value: string) => void) => (e: { target: { value: string } }) => {
    set(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Members"
        description={members.data ? `${members.data.meta.total} members` : "Loading…"}
      >
        {can("members.add") && (
          <>
            <ImportMembersDialog />
            <AddMemberDialog />
          </>
        )}
      </PageHeader>

      {can("members.add") && (
        <div className="flex gap-1 border-b border-border" role="tablist">
          {(
            [
              ["members", "Members"],
              ["requests", "Join requests"],
              ["links", "Invite links"],
            ] as const
          ).map(([id, text]) => (
            <button
              key={id}
              role="tab"
              aria-selected={section === id}
              onClick={() => setSection(id)}
              className={`px-4 py-2 text-sm border-b-2 ${section === id ? "border-primary text-foreground font-medium" : "border-transparent text-muted-foreground"}`}
            >
              {text}
              {id === "requests" && requestCount ? (
                <span className="ml-2 rounded-full bg-primary text-primary-foreground text-badge font-semibold px-1.5 py-0.5">
                  {requestCount}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      )}

      {section === "requests" && <JoinRequests />}
      {section === "links" && <InviteLinks />}

      {section === "members" && (
        <>
          <Card className="p-3 flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 min-w-64">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search members"
                placeholder="Search by name or ID…"
                className="pl-9"
                value={q}
                onChange={filter(setQ)}
              />
            </div>
            <select
              aria-label="Role"
              className="h-9 min-w-0 flex-1 sm:flex-none rounded-md border bg-background px-3 text-sm"
              value={roleId}
              onChange={filter(setRoleId)}
            >
              <option value="">All roles</option>
              <RoleOptions roles={roles.data} />
            </select>
            <select
              aria-label="Status"
              className="h-9 min-w-0 flex-1 sm:flex-none rounded-md border bg-background px-3 text-sm"
              value={status}
              onChange={filter(setStatus)}
            >
              <option value="">All status</option>
              <option value="active">Active</option>
              <option value="invited">Invited</option>
              <option value="inactive">Inactive</option>
            </select>
            <div className="ml-auto flex items-center border rounded-md p-0.5">
              <button
                aria-label="Grid view"
                onClick={() => setView("grid")}
                className={`p-1.5 rounded ${view === "grid" ? "bg-muted" : ""}`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                aria-label="Table view"
                onClick={() => setView("table")}
                className={`p-1.5 rounded ${view === "table" ? "bg-muted" : ""}`}
              >
                <ListIcon className="h-4 w-4" />
              </button>
            </div>
          </Card>

          <Load query={members}>
            {({ data, meta }) =>
              data.length === 0 ? (
                <Card className="p-4">
                  <Empty>No members match.</Empty>
                </Card>
              ) : view === "grid" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {data.map((m) => (
                      <Card key={m.id} className="p-4 hover:shadow-card transition-shadow">
                        <div className="flex items-start gap-3">
                          <UserAvatar name={m.fullName} src={m.avatarUrl} className="h-12 w-12" />
                          <div className="min-w-0 flex-1">
                            <div className="font-medium truncate">{m.fullName}</div>
                            <div className="text-xs text-muted-foreground">
                              {m.memberNumber} · {m.role.name}
                            </div>
                          </div>
                          <StatusBadge>{m.status}</StatusBadge>
                        </div>
                        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
                          <div>
                            <div className="text-xs uppercase text-muted-foreground">Shares</div>
                            <div className="text-sm font-medium">{m.shares}</div>
                          </div>
                          <div>
                            <div className="text-xs uppercase text-muted-foreground">Savings</div>
                            <div className="text-sm font-medium">{compact(m.savings)}</div>
                          </div>
                          <div>
                            <div className="text-xs uppercase text-muted-foreground">Loan</div>
                            <div className="text-sm font-medium">
                              {m.loanOutstanding ? compact(m.loanOutstanding) : "—"}
                            </div>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full mt-4"
                          onClick={() => setSelected(m.id)}
                        >
                          View
                        </Button>
                      </Card>
                    ))}
                  </div>
                  <Pager meta={meta} onPage={setPage} />
                </>
              ) : (
                <Card className="p-0 overflow-hidden">
                  <DataTable title="All Members" server={{ ...meta, onPageChange: setPage }}>
                    <table className="w-full text-sm">
                      <thead>
                        <tr>
                          <th className="text-left">Member</th>
                          <th className="text-left">ID</th>
                          <th className="text-left">Role</th>
                          <th className="text-right">Shares</th>
                          <th className="text-right">Savings</th>
                          <th className="text-right">Loan</th>
                          <th className="text-left">Status</th>
                          <th></th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.map((m) => (
                          <tr key={m.id}>
                            <td className="flex items-center gap-2 font-medium text-foreground">
                              <UserAvatar
                                name={m.fullName}
                                src={m.avatarUrl}
                                className="size-7 inline-grid align-middle mr-2"
                              />
                              {m.fullName}
                            </td>
                            <td className="font-mono text-xs text-muted-foreground">
                              {m.memberNumber}
                            </td>
                            <td>{m.role.name}</td>
                            <td className="text-right">{m.shares}</td>
                            <td className="text-right font-mono">{money(m.savings)}</td>
                            <td className="text-right font-mono">
                              {m.loanOutstanding ? money(m.loanOutstanding) : "—"}
                            </td>
                            <td>
                              <StatusBadge>{m.status}</StatusBadge>
                            </td>
                            <td>
                              <Button variant="ghost" size="sm" onClick={() => setSelected(m.id)}>
                                View
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </DataTable>
                </Card>
              )
            }
          </Load>
        </>
      )}

      <MemberDrawer memberId={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

const compact = (n: number) =>
  new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(n);
