import type { UseQueryResult } from "@tanstack/react-query";
import { ArrowDownRight, ArrowUpRight, Minus, Table2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { ResponsiveContainer } from "recharts";
import { ErrorNote, Loading } from "@/components/app/states";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type Preset, PRESETS, presetRange, type Range } from "@/lib/reports";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ date range */

/** One filter row above everything it scopes: presets first, a custom range after. */
export function RangeFilter({
  preset,
  range,
  today,
  onChange,
}: {
  preset: Preset;
  range: Range;
  today: string;
  onChange: (preset: Preset, range: Range) => void;
}) {
  const invalid = range.from > range.to;
  return (
    <div className="flex flex-wrap items-center gap-3 print:hidden">
      <div
        role="radiogroup"
        aria-label="Report period"
        className="flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
      >
        {PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={preset === p.id}
            onClick={() => onChange(p.id, presetRange(p.id, today))}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm transition-colors",
              preset === p.id
                ? "bg-secondary font-medium text-secondary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="date"
          aria-label="From date"
          className="w-auto bg-card"
          value={range.from}
          max={today}
          onChange={(e) => e.target.value && onChange("custom", { ...range, from: e.target.value })}
        />
        <span className="text-sm text-muted-foreground">to</span>
        <Input
          type="date"
          aria-label="To date"
          className="w-auto bg-card"
          value={range.to}
          max={today}
          onChange={(e) => e.target.value && onChange("custom", { ...range, to: e.target.value })}
        />
      </div>
      {invalid && (
        <p role="alert" className="text-caption text-destructive">
          The start date must be before the end date.
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ figures */

/** A stat tile: label, value, and the change against the previous period of the same length. */
export function StatTile({
  label,
  value,
  delta,
  upIsGood = true,
  note,
  against = "previous period",
}: {
  label: string;
  value: string;
  delta?: number | null;
  upIsGood?: boolean;
  note?: string;
  /** What the change is measured against. */
  against?: string;
}) {
  const direction = delta == null || Math.abs(delta) < 0.05 ? 0 : delta > 0 ? 1 : -1;
  const good = direction === 0 ? null : direction > 0 === upIsGood;
  const Icon = direction > 0 ? ArrowUpRight : direction < 0 ? ArrowDownRight : Minus;
  return (
    <Card className="p-4 flex flex-col gap-1">
      <div className="text-caption text-muted-foreground">{label}</div>
      <div className="text-title font-semibold text-foreground">{value}</div>
      {delta !== undefined && (
        <div className="flex flex-wrap items-center gap-1.5 text-caption">
          {delta === null ? (
            <span className="text-muted-foreground">No earlier figures to compare</span>
          ) : (
            <>
              <span
                className={cn(
                  "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium",
                  good === null && "bg-muted text-body",
                  good === true && "bg-success-soft text-success",
                  good === false && "bg-danger-soft text-destructive",
                )}
              >
                <Icon className="size-3" aria-hidden="true" />
                {direction === 0
                  ? "0%"
                  : `${Math.abs(delta).toFixed(Math.abs(delta) < 10 ? 1 : 0)}%`}
              </span>
              <span className="text-muted-foreground">
                {direction > 0 ? "up" : direction < 0 ? "down" : "no change"} vs {against}
              </span>
            </>
          )}
        </div>
      )}
      {note && <div className="text-caption text-muted-foreground">{note}</div>}
    </Card>
  );
}

export function StatRow({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">{children}</div>;
}

/* ------------------------------------------------------------------ chart card */

export type Series = { key: string; name: string; color: string; kind?: "bar" | "line" };

/** Legend keys mirror the mark: a square for bars, a short line for lines. */
function Legend({ series }: { series: Series[] }) {
  if (series.length < 2) return null;
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
      {series.map((s) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={s.kind === "line" ? "h-0.5 w-3.5 rounded-full" : "size-2.5 rounded-sm"}
            style={{ background: s.color }}
          />
          {s.name}
        </li>
      ))}
    </ul>
  );
}

/**
 * A chart in a card with a title, a legend for two or more series, and a table view
 * so every value can be read without hovering.
 */
export function ChartCard({
  title,
  subtitle,
  series,
  table,
  height = 280,
  children,
}: {
  title: string;
  subtitle?: string;
  series: Series[];
  table: { columns: string[]; rows: (string | number)[][] };
  height?: number;
  children: React.ReactElement;
}) {
  const [showTable, setShowTable] = useState(false);
  return (
    <Card className="p-5 space-y-3 break-inside-avoid">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="font-display font-semibold text-title tracking-title text-foreground">
            {title}
          </div>
          {subtitle && <p className="text-caption text-muted-foreground">{subtitle}</p>}
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-pressed={showTable}
          onClick={() => setShowTable(!showTable)}
          className="print:hidden"
        >
          <Table2 className="size-4" /> {showTable ? "Chart" : "Table"}
        </Button>
      </div>
      <Legend series={series} />
      {showTable ? (
        <div className="max-h-80 overflow-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr>
                {table.columns.map((c, i) => (
                  <th key={c} className={i === 0 ? "text-left" : "text-right"}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, i) => (
                    <td key={i} className={i === 0 ? "text-foreground" : "text-right font-mono"}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        // The height includes the x-axis band, so axis labels never get cut off.
        <div style={{ height }}>
          <ResponsiveContainer>{children}</ResponsiveContainer>
        </div>
      )}
    </Card>
  );
}

/** Tooltip: one readout for every series at that point; value strong, name secondary. */
export function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ dataKey?: unknown; name?: unknown; value?: unknown; color?: string }>;
  label?: unknown;
  format: (value: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-border bg-popover px-3 py-2 shadow-card text-caption">
      <div className="mb-1 text-muted-foreground">{String(label ?? "")}</div>
      <ul className="space-y-1">
        {payload.map((p) => (
          <li key={String(p.dataKey)} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-0.5 w-3 rounded-full"
              style={{ background: p.color }}
            />
            <span className="font-semibold text-foreground tabular-nums">
              {format(Number(p.value))}
            </span>
            <span className="text-muted-foreground">{String(p.name ?? "")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ------------------------------------------------------------------ ranked bars */

/**
 * Ranked horizontal bars, one hue: comparing parts with each other. The value sits at
 * the bar's end; the name is the row label.
 */
export function RankedBars({
  title,
  subtitle,
  rows,
  format,
  empty,
}: {
  title: string;
  subtitle?: string;
  rows: { label: string; value: number; detail?: string }[];
  format: (value: number) => string;
  empty: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Card className="p-5 space-y-4 break-inside-avoid">
      <div>
        <div className="font-display font-semibold text-title tracking-title text-foreground">
          {title}
        </div>
        {subtitle && <p className="text-caption text-muted-foreground">{subtitle}</p>}
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((r) => (
            <li
              key={r.label}
              className="grid grid-cols-[minmax(6rem,10rem)_1fr] items-center gap-3"
              title={`${r.label}: ${format(r.value)}${r.detail ? ` · ${r.detail}` : ""}`}
            >
              <span className="truncate text-sm text-foreground">{r.label}</span>
              <span className="flex items-center gap-2 min-w-0">
                {r.value > 0 && (
                  <span
                    className="h-3 rounded-r-[4px] bg-[var(--series-1)]"
                    style={{ width: `${Math.max(1, (r.value / max) * 75)}%` }}
                  />
                )}
                <span className="text-caption font-medium text-foreground tabular-nums whitespace-nowrap">
                  {format(r.value)}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ loading */

/** Skeleton only on first load; a refetch keeps the previous figures, dimmed. */
export function ReportLoad<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>;
  children: (data: T) => ReactNode;
}) {
  if (query.data === undefined) {
    if (query.isError) return <ErrorNote error={query.error} retry={() => void query.refetch()} />;
    return <Loading rows={3} />;
  }
  return (
    <div
      aria-busy={query.isFetching}
      className={cn("transition-opacity", query.isPlaceholderData && "opacity-60")}
    >
      {children(query.data)}
    </div>
  );
}
