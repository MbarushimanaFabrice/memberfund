import { Plus, Upload } from "lucide-react";
import { useState } from "react";
import { CheckField, FormDialog, SelectField, TextField, field } from "@/components/app/forms";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { useApi, useCurrency } from "@/lib/api/hooks";
import type { FileJob, MemberDetail, Role } from "@/lib/api/types";
import { useCan } from "@/lib/auth/session";
import { download, waitForJob } from "@/lib/files";
import { toMajor, toMinor } from "@/lib/format";

export const useRoles = (enabled = true) => useApi<Role[]>("/coop/roles", undefined, { enabled });

export function RoleOptions({ roles }: { roles: Role[] | undefined }) {
  return (
    <>
      {roles?.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
        </option>
      ))}
    </>
  );
}

export function AddMemberDialog() {
  const can = useCan();
  const currency = useCurrency();
  const roles = useRoles();
  const [email, setEmail] = useState("");
  const memberRole = roles.data?.find((r) => r.systemKey === "member")?.id;

  return (
    <FormDialog
      title="Add New Member"
      trigger={
        <Button size="sm">
          <Plus className="size-4" /> Add Member
        </Button>
      }
      submitLabel="Create Member"
      success="Member added"
      onOpenChange={(open) => !open && setEmail("")}
      onSubmit={(data) => {
        const shares = Number(data.get("initialShares") || 0);
        const contribution = field(data, "monthlyContribution");
        return api.post("/coop/members", {
          fullName: field(data, "fullName"),
          email: field(data, "email"),
          phone: field(data, "phone"),
          nationalId: field(data, "nationalId"),
          memberNumber: field(data, "memberNumber"),
          roleId: field(data, "roleId"),
          initialShares: shares,
          monthlyContribution: contribution ? toMinor(contribution, currency) : undefined,
          sendInvitation: data.get("sendInvitation") === "on",
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <TextField
          className="col-span-2"
          label="Full Name"
          name="fullName"
          placeholder="Jane Doe"
          required
          minLength={2}
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          placeholder="jane@coop.rw"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <TextField label="Phone" name="phone" placeholder="+250…" />
        <TextField label="National ID" name="nationalId" placeholder="1199…" />
        <TextField label="Member ID" name="memberNumber" placeholder="Auto" />
        <SelectField
          key={memberRole}
          label="Role"
          name="roleId"
          defaultValue={memberRole}
          className="col-span-2"
        >
          <RoleOptions roles={roles.data} />
        </SelectField>
        <TextField
          label={`Monthly contribution (${currency})`}
          name="monthlyContribution"
          type="number"
          min="0"
          step="any"
        />
        <TextField
          label="Initial Shares"
          name="initialShares"
          type="number"
          min="0"
          defaultValue={0}
          disabled={!can("shares.manage")}
        />
        <div className="col-span-2">
          <CheckField
            label="Send invitation email"
            name="sendInvitation"
            disabled={!email.trim()}
            defaultChecked
          />
        </div>
      </div>
    </FormDialog>
  );
}

export function ImportMembersDialog() {
  const [result, setResult] = useState<FileJob["result"]>(null);
  const [open, setOpen] = useState(false);
  return (
    <FormDialog
      title="Import members from CSV"
      description="Upload a .csv file that follows the template."
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setResult(null);
      }}
      trigger={
        <Button variant="outline" size="sm">
          <Upload className="size-4" /> Import CSV
        </Button>
      }
      submitLabel="Upload"
      onSubmit={async (data) => {
        const file = data.get("file") as File;
        const job = await api.upload<FileJob>("/coop/members/import", file, {
          sendInvitations: data.get("sendInvitations") === "on" ? "true" : "false",
        });
        const done = await waitForJob(job);
        const summary = done.result;
        const { toast } = await import("sonner");
        toast.success(
          `Import finished: ${summary?.created ?? 0} added, ${summary?.linked ?? 0} linked`,
        );
        if (summary?.failed?.length) {
          setResult(summary);
          // Keep the dialog open so the rejected rows can be read.
          throw new (await import("@/lib/api/client")).ApiError(
            422,
            "IMPORT",
            `${summary.failed.length} row(s) could not be imported.`,
          );
        }
      }}
    >
      <TextField label="CSV file" name="file" type="file" accept=".csv,text/csv" required />
      <CheckField label="Email invitations to members with an address" name="sendInvitations" />
      <Button
        type="button"
        variant="link"
        className="px-0"
        onClick={() => void download("/coop/members/import/template.csv")}
      >
        Download the template
      </Button>
      {result?.failed && (
        <ul className="max-h-40 overflow-y-auto text-xs text-destructive space-y-1">
          {result.failed.map((f) => (
            <li key={f.row}>
              Row {f.row} ({f.name}): {f.reason}
            </li>
          ))}
        </ul>
      )}
    </FormDialog>
  );
}

export function EditMemberDialog({ member }: { member: MemberDetail }) {
  const currency = useCurrency();
  return (
    <FormDialog
      title="Edit member"
      trigger={
        <Button variant="outline" className="flex-1">
          Edit
        </Button>
      }
      success="Member updated"
      onSubmit={(data) => {
        const changed = (name: "fullName" | "email" | "phone" | "nationalId") => {
          const value = field(data, name);
          return value === (member[name] ?? undefined) ? undefined : value;
        };
        const contribution = field(data, "monthlyContribution");
        return api.patch(`/coop/members/${member.id}`, {
          fullName: changed("fullName"),
          email: changed("email"),
          phone: changed("phone"),
          nationalId: changed("nationalId"),
          monthlyContribution: contribution ? toMinor(contribution, currency) : undefined,
        });
      }}
    >
      <TextField label="Full name" name="fullName" defaultValue={member.fullName} required />
      <TextField label="Email" name="email" type="email" defaultValue={member.email ?? ""} />
      <TextField label="Phone" name="phone" defaultValue={member.phone ?? ""} />
      <TextField label="National ID" name="nationalId" defaultValue={member.nationalId ?? ""} />
      <TextField
        label={`Monthly contribution (${currency})`}
        name="monthlyContribution"
        type="number"
        min="0"
        step="any"
        defaultValue={toMajor(member.monthlyContribution, currency)}
      />
    </FormDialog>
  );
}

export function ChangeRoleDialog({ member }: { member: MemberDetail }) {
  const roles = useRoles();
  return (
    <FormDialog
      title={`Change role · ${member.fullName}`}
      trigger={
        <Button variant="outline" className="flex-1">
          Change Role
        </Button>
      }
      success="Role changed"
      onSubmit={(data) =>
        api.patch(`/coop/members/${member.id}/role`, { roleId: field(data, "roleId") })
      }
    >
      <SelectField
        key={roles.data?.length}
        label="Role"
        name="roleId"
        defaultValue={member.role.id}
      >
        <RoleOptions roles={roles.data} />
      </SelectField>
    </FormDialog>
  );
}
