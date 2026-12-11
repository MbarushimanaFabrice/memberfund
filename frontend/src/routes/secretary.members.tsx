import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { InviteLinks, JoinRequests, useJoinRequestCount } from "@/components/app/joining";
import { AddMemberDialog, ImportMembersDialog } from "@/components/app/member-dialogs";
import { MemberDrawer } from "@/components/app/member-drawer";
import { Load } from "@/components/app/states";
import { UserAvatar } from "@/components/app/user-avatar";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DataTable } from "@/components/dashboard/DataTable";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useDebounced, useMoney, usePaged } from "@/lib/api/hooks";
import type { Member } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/secretary/members")({
  head: () => pageHead("View Members", "Directory of cooperative members and savings."),
  component: ViewMembers,
});

type Section = "members" | "requests" | "links";

function ViewMembers() {
  const can = useCan();
  const money = useMoney();
  const requestCount = useJoinRequestCount();
  const [section, setSection] = useState<Section>("members");
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const members = usePaged<Member>("/coop/members", {
    q: useDebounced(q.trim()),
    page,
    pageSize: 10,
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Members" description="Directory of cooperative members.">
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
              ["requests", `Join requests${requestCount ? ` (${requestCount})` : ""}`],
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
            </button>
          ))}
        </div>
      )}

      {section === "requests" && <JoinRequests />}
      {section === "links" && <InviteLinks />}

      {section === "members" && (
        <>
          <Input
            aria-label="Search members"
            placeholder="Search all members by name or ID…"
            className="max-w-md bg-card"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <Load query={members}>
            {({ data, meta }) => (
              <Card className="p-0 overflow-hidden">
                <DataTable title="Cooperative Members" server={{ ...meta, onPageChange: setPage }}>
                  <table className="w-full text-sm">
                    <thead>
                      <tr>
                        <th className="text-left">Member</th>
                        <th className="text-left">ID</th>
                        <th className="text-left">Role</th>
                        <th className="text-right">Savings</th>
                        <th className="text-left">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.map((m) => (
                        <tr key={m.id} className="cursor-pointer" onClick={() => setOpen(m.id)}>
                          <td className="flex items-center gap-3 font-medium text-foreground">
                            <UserAvatar
                              name={m.fullName}
                              src={m.avatarUrl}
                              className="size-7 inline-grid align-middle mr-2"
                            />
                            {m.fullName}
                          </td>
                          <td className="font-mono text-muted-foreground">{m.memberNumber}</td>
                          <td>{m.role.name}</td>
                          <td className="text-right font-mono">{money(m.savings)}</td>
                          <td>
                            <StatusBadge>{m.status}</StatusBadge>
                          </td>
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

      <MemberDrawer memberId={open} onClose={() => setOpen(null)} />
    </div>
  );
}
