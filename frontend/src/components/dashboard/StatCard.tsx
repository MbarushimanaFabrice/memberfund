import type { LucideIcon } from "lucide-react";
import { Activity, ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({ title, value, caption, delta, icon: Icon = Activity, highlighted = false, miniBars = false }: { title: string; value: string | number; caption?: string; delta?: string; icon?: LucideIcon; highlighted?: boolean; miniBars?: boolean }) {
  return <Card className={cn("relative overflow-hidden p-5 flex flex-col min-h-48", highlighted && "stat-highlight bg-primary text-primary-foreground border-primary")}>
    {highlighted && <Activity aria-hidden="true" className="absolute -right-8 top-5 size-48 opacity-[0.07]" strokeWidth={1} />}
    <div className="relative flex items-center gap-2.5">
      <span className={cn("grid place-items-center size-8 shrink-0 rounded-lg", highlighted ? "bg-primary-foreground/15" : "bg-secondary text-primary")}><Icon className="size-4" /></span>
      <span className={cn("text-sm font-medium", highlighted ? "text-primary-foreground" : "text-body")}>{title}</span>
    </div>
    <div className="relative mt-5 flex items-center flex-wrap gap-2">
      <span className="text-display font-semibold tracking-display tabular-nums break-words">{value}</span>
      {delta && <span className={cn("inline-flex gap-0.5 items-center rounded-full px-2 py-1 text-xs font-medium", highlighted ? "bg-primary-foreground/15" : "bg-success-soft text-success")}><ArrowUpRight className="size-3" />{delta}</span>}
    </div>
    <div className="relative flex gap-3 items-end mt-auto pt-4">
      {miniBars && <div className="flex items-end gap-1 shrink-0 h-9" aria-hidden="true">{["h-3", "h-6", "h-4", "h-8", "h-5", "h-7", "h-9"].map((height, i) => <span key={i} className={cn("w-1.5 rounded-t-sm bg-primary", height, i < 3 && "opacity-40")} />)}</div>}
      <p className={cn("text-caption", highlighted ? "text-primary-foreground/80" : "text-muted-foreground")}>{caption}</p>
    </div>
    {highlighted && <div className="relative mt-3 h-1 w-full rounded-full bg-primary-foreground/20"><div className="h-full w-4/5 rounded-full bg-primary-foreground" /></div>}
  </Card>;
}
