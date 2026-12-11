import { Badge } from "@/components/ui/badge";
import { label } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatusBadge({ children }: { children: string }) {
  const tone =
    /overdue|reject|inactive|delete|revers|fail|suspend|revoked|removed|cancel|declin/i.test(
      children,
    )
      ? "bg-danger-soft text-destructive"
      : /pending|withdrawal|upcoming|invited|partial|due|queued|processing/i.test(children)
        ? "bg-warning-soft text-warning"
        : /loan|create|update|repayment|export|login|in_progress/i.test(children)
          ? "bg-info-soft text-info"
          : /approve/i.test(children)
            ? "bg-secondary text-secondary-foreground"
            : /deposit|active|paid|confirmed|dividend|distribut/i.test(children)
              ? "bg-success-soft text-success"
              : "bg-muted text-body";
  return (
    <Badge className={cn("border-0 font-medium whitespace-nowrap", tone)}>{label(children)}</Badge>
  );
}
