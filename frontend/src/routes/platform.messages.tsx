import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Pager } from "@/components/app/pager";
import { Empty, Load } from "@/components/app/states";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { useAction, usePaged } from "@/lib/api/hooks";
import type { ContactMessage } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";
import { pageHead } from "@/lib/page-head";

export const Route = createFileRoute("/platform/messages")({
  head: () => pageHead("Contact Messages", "Messages sent from the website."),
  component: MessagesPage,
});

function MessagesPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const list = usePaged<ContactMessage>("/platform/contact-messages", {
    status,
    page,
    pageSize: 10,
  });
  const set = useAction(({ id, next }: { id: string; next: ContactMessage["status"] }) =>
    api.patch(`/platform/contact-messages/${id}`, { status: next }),
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Contact Messages" description="Sent through the website's contact form." />
      <select
        aria-label="Status"
        className="h-9 rounded-md border bg-background px-3 text-sm"
        value={status}
        onChange={(e) => {
          setStatus(e.target.value);
          setPage(1);
        }}
      >
        <option value="">All</option>
        <option value="new">New</option>
        <option value="read">Read</option>
        <option value="archived">Archived</option>
      </select>
      <Load query={list}>
        {({ data, meta }) => (
          <div className="space-y-3">
            {data.length === 0 && (
              <Card className="p-4">
                <Empty>No messages.</Empty>
              </Card>
            )}
            {data.map((m) => (
              <Card key={m.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-48">
                    <div className="font-medium text-foreground">
                      {m.name}
                      {m.cooperativeName ? ` · ${m.cooperativeName}` : ""}
                    </div>
                    <a className="text-xs text-primary hover:underline" href={`mailto:${m.email}`}>
                      {m.email}
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {" "}
                      · {formatDateTime(m.createdAt)}
                    </span>
                  </div>
                  <StatusBadge>{m.status}</StatusBadge>
                  {m.status === "new" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => set.mutate({ id: m.id, next: "read" })}
                    >
                      Mark read
                    </Button>
                  )}
                  {m.status !== "archived" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => set.mutate({ id: m.id, next: "archived" })}
                    >
                      Archive
                    </Button>
                  )}
                </div>
                <p className="text-sm whitespace-pre-wrap">{m.message}</p>
              </Card>
            ))}
            <Pager meta={meta} onPage={setPage} />
          </div>
        )}
      </Load>
    </div>
  );
}
