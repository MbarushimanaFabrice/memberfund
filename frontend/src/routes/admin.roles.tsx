import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Load } from "@/components/app/states";
import { useRoles } from "@/components/app/member-dialogs";
import { pageHead } from "@/lib/page-head";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api, ApiError, errorMessage } from "@/lib/api/client";
import { useAction, useApi, useRefresh } from "@/lib/api/hooks";
import type { PermissionGroup, Role } from "@/lib/api/types";
import { reloadSession, useCan } from "@/lib/auth/session";
import { label } from "@/lib/format";

export const Route = createFileRoute("/admin/roles")({
  head: () => pageHead("Roles & Permissions", "Define cooperative roles and permission matrices."),
  component: RolesPage,
});

function RolesPage() {
  const can = useCan();
  const roles = useRoles();
  const manage = can("settings.manage");
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const editor = useRef<HTMLDivElement>(null);
  const remove = useAction((id: string) => api.del(`/coop/roles/${id}`), {
    success: "Role deleted",
  });

  function edit(role: Role | "new") {
    setEditing(role);
    setTimeout(() => editor.current?.scrollIntoView({ behavior: "smooth" }), 0);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Roles & Permissions" description="Define what each role can see and do.">
        {manage && (
          <Button onClick={() => edit("new")}>
            <Plus className="size-4" /> New Role
          </Button>
        )}
      </PageHeader>

      <Load query={roles}>
        {(data) => (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* The fixed Admin role always has every permission: nothing to show or change. */}
            {data
              .filter((r) => r.systemKey !== "admin")
              .map((r) => (
                <Card key={r.id} className="p-5 flex flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-title tracking-title">
                          {r.name}
                        </span>
                        {r.isFixed && (
                          <Badge variant="secondary" className="text-xs">
                            Fixed
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">{r.description}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-display font-semibold">{r.memberCount}</div>
                      <div className="text-xs uppercase text-muted-foreground">members</div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {r.systemKey === "admin" ? (
                      <Badge variant="secondary" className="font-normal">
                        All permissions
                      </Badge>
                    ) : r.permissions.length === 0 ? (
                      <Badge variant="secondary" className="font-normal">
                        Own account only
                      </Badge>
                    ) : (
                      r.permissions.map((p) => (
                        <Badge key={p} variant="secondary" className="font-normal">
                          {label(p.replace(".", " "))}
                        </Badge>
                      ))
                    )}
                  </div>
                  {manage && !r.isFixed && (
                    <div className="flex gap-2 mt-4 pt-4 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => edit(r)}
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive"
                        aria-label={`Delete ${r.name}`}
                        title={
                          r.memberCount > 0
                            ? "Move its members to another role first"
                            : "Delete role"
                        }
                        disabled={r.memberCount > 0 || remove.isPending}
                        onClick={() =>
                          window.confirm(`Delete the ${r.name} role?`) && remove.mutate(r.id)
                        }
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
          </div>
        )}
      </Load>

      <div ref={editor}>
        {manage && editing && (
          <Editor
            key={editing === "new" ? "new" : `${editing.id}-${editing.version}`}
            role={editing === "new" ? null : editing}
            close={() => setEditing(null)}
          />
        )}
      </div>
    </div>
  );
}

function Editor({ role, close }: { role: Role | null; close: () => void }) {
  const groups = useApi<PermissionGroup[]>("/coop/permissions");
  const refresh = useRefresh();
  const [pending, setPending] = useState(false);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body = {
      name: String(data.get("name")).trim(),
      description: String(data.get("description")).trim() || undefined,
      permissions: data.getAll("permissions").map(String),
    };
    setPending(true);
    try {
      if (role) await api.patch(`/coop/roles/${role.id}`, { ...body, version: role.version });
      else await api.post("/coop/roles", body);
      toast.success(role ? "Role updated" : "Role created");
      await refresh();
      await reloadSession();
      close();
    } catch (error) {
      toast.error(errorMessage(error));
      if (error instanceof ApiError && error.code === "VERSION_MISMATCH") {
        await refresh();
        close();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <Card className="p-5">
      <form onSubmit={save}>
        <div className="font-display font-semibold text-title tracking-title mb-1">
          Permission Matrix · {role?.name ?? "New Role"}
        </div>
        <div className="text-xs text-muted-foreground mb-4">
          Customize which actions this role can perform.
        </div>
        <div className="grid sm:grid-cols-2 gap-3 mb-4">
          <div>
            <Label htmlFor="role-name">Role name</Label>
            <Input
              id="role-name"
              name="name"
              required
              minLength={2}
              maxLength={60}
              defaultValue={role?.name}
            />
          </div>
          <div>
            <Label htmlFor="role-description">Description</Label>
            <Input
              id="role-description"
              name="description"
              maxLength={200}
              defaultValue={role?.description ?? ""}
            />
          </div>
        </div>
        <Load query={groups}>
          {(data) => (
            <div className="space-y-3">
              {data.map((row) => (
                <div
                  key={row.group}
                  className="grid grid-cols-[140px_1fr] gap-4 items-center py-2 border-b last:border-0"
                >
                  <div className="font-medium text-sm">{row.group}</div>
                  <div className="flex flex-wrap gap-3">
                    {row.items.map((p) => (
                      <label key={p.key} className="flex items-center gap-1.5 text-sm">
                        <input
                          type="checkbox"
                          name="permissions"
                          value={p.key}
                          defaultChecked={role?.permissions.includes(p.key)}
                          className="rounded"
                        />{" "}
                        {p.label}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Load>
        <div className="flex gap-2 mt-4">
          <Button type="submit" disabled={pending || !groups.data}>
            {pending ? "Saving…" : "Save role"}
          </Button>
          <Button type="button" variant="ghost" onClick={close}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
