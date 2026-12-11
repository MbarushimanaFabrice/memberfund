import { Search } from "lucide-react";
import { useState } from "react";
import { UserAvatar } from "@/components/app/user-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useApi, useDebounced, useMoney } from "@/lib/api/hooks";
import type { MemberMatch } from "@/lib/api/types";

/** Search-as-you-type member selector. */
export function MemberPicker({
  value,
  onChange,
}: {
  value: MemberMatch | null;
  onChange: (member: MemberMatch | null) => void;
}) {
  const [query, setQuery] = useState("");
  const term = useDebounced(query.trim(), 250);
  const money = useMoney();
  const matches = useApi<MemberMatch[]>(
    "/coop/members/search",
    { q: term, limit: 6 },
    { enabled: term.length > 0 },
  );

  if (value)
    return (
      <div className="flex items-center justify-between gap-3 p-3 border rounded-lg">
        <div className="flex items-center gap-3 min-w-0">
          <UserAvatar name={value.fullName} src={value.avatarUrl} className="size-9" />
          <div className="min-w-0">
            <div className="font-medium text-sm truncate">{value.fullName}</div>
            <div className="text-xs text-muted-foreground">
              {value.memberNumber} · Balance {money(value.savings)}
            </div>
          </div>
        </div>
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
          Change
        </Button>
      </div>
    );

  return (
    <div className="relative">
      <Search className="size-4 absolute left-3 top-2.5 text-muted-foreground" />
      <Input
        aria-label="Search member"
        placeholder="Search member by name or ID…"
        className="pl-9"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {term && matches.data && (
        <div className="absolute z-20 mt-1 w-full border rounded-lg bg-popover shadow-lg overflow-hidden">
          {matches.data.length === 0 && (
            <p className="px-3 py-3 text-xs text-muted-foreground">No members found</p>
          )}
          {matches.data.map((member) => (
            <button
              type="button"
              key={member.id}
              onClick={() => {
                onChange(member);
                setQuery("");
              }}
              className="w-full flex items-center gap-3 px-3 py-2 hover:bg-muted text-left"
            >
              <UserAvatar name={member.fullName} src={member.avatarUrl} className="size-7" />
              <span className="flex-1 min-w-0">
                <span className="block text-sm font-medium truncate">{member.fullName}</span>
                <span className="block text-xs text-muted-foreground">{member.memberNumber}</span>
              </span>
              <span className="text-xs text-muted-foreground">{money(member.savings)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
