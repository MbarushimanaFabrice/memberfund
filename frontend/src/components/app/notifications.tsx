import { Bell } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api } from "@/lib/api/client";
import { useAction, useApi, usePaged } from "@/lib/api/hooks";
import type { Notification } from "@/lib/api/types";
import { formatDateTime } from "@/lib/format";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unread = useApi<{ count: number }>("/me/notifications/unread-count", undefined, {
    refetchInterval: 60_000,
  });
  const list = usePaged<Notification>("/me/notifications", { pageSize: 10 }, { enabled: open });
  const readAll = useAction(() => api.post("/me/notifications/read-all"));
  const readOne = useAction((id: string) => api.post(`/me/notifications/${id}/read`));
  const count = unread.data?.count ?? 0;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative shrink-0"
          aria-label={count ? `Notifications, ${count} unread` : "Notifications"}
        >
          <Bell className="size-[18px]" />
          {count > 0 && (
            <span className="absolute right-2.5 top-2 size-1.5 rounded-full bg-destructive" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
        <div className="flex items-center justify-between">
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          {count > 0 && (
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => readAll.mutate()}>
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator />
        {list.data?.data.length === 0 && (
          <p className="px-3 py-4 text-xs text-muted-foreground">You're all caught up.</p>
        )}
        {list.data?.data.map((item) => (
          <button
            key={item.id}
            onClick={() => !item.readAt && readOne.mutate(item.id)}
            className="block w-full text-left px-3 py-2.5 rounded-lg hover:bg-muted"
          >
            <span className="flex items-center gap-2 text-xs font-semibold text-foreground">
              {!item.readAt && <span className="size-1.5 rounded-full bg-primary shrink-0" />}
              {item.title}
            </span>
            <span className="block text-xs text-muted-foreground mt-0.5">{item.body}</span>
            <span className="block text-caption text-muted-foreground mt-1">
              {formatDateTime(item.createdAt)}
            </span>
          </button>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
