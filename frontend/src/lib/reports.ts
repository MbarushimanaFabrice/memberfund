/** Report periods, comparisons and chart styling shared by every report screen. */

export type Range = { from: string; to: string };
export type Preset = "month" | "3m" | "6m" | "12m" | "ytd" | "last-year" | "custom";

export const PRESETS: { id: Exclude<Preset, "custom">; label: string }[] = [
  { id: "month", label: "This month" },
  { id: "3m", label: "3 months" },
  { id: "6m", label: "6 months" },
  { id: "12m", label: "12 months" },
  { id: "ytd", label: "This year" },
  { id: "last-year", label: "Last year" },
];

const monthsBack = (today: string, n: number) => {
  const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - n);
  return d.toISOString().slice(0, 10);
};

/** The dates a preset covers, ending today in the cooperative's time zone. */
export function presetRange(preset: Exclude<Preset, "custom">, today: string): Range {
  const year = Number(today.slice(0, 4));
  switch (preset) {
    case "month":
      return { from: `${today.slice(0, 7)}-01`, to: today };
    case "3m":
      return { from: monthsBack(today, 2), to: today };
    case "6m":
      return { from: monthsBack(today, 5), to: today };
    case "12m":
      return { from: monthsBack(today, 11), to: today };
    case "ytd":
      return { from: `${year}-01-01`, to: today };
    case "last-year":
      return { from: `${year - 1}-01-01`, to: `${year - 1}-12-31` };
  }
}

export const formatDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

const compactFormat = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
/** Axis ticks: in full under 10,000, compact above (10K, 1.2M). */
export const axisNumber = (value: number) =>
  Math.abs(value) < 10_000 ? value.toLocaleString("en-US") : compactFormat.format(value);

/** Percentage change against the previous period, or null when there is nothing to compare. */
export const change = (current: number, previous: number | undefined) =>
  previous === undefined || previous === 0 ? null : ((current - previous) / previous) * 100;

/** Shared axis and grid styling: hairline, solid, recessive. */
export const axisProps = {
  tickLine: false,
  axisLine: false,
  fontSize: 12,
  stroke: "var(--muted-foreground)",
} as const;
export const gridProps = { stroke: "var(--border)", vertical: false } as const;
/** Bars: at most 24px wide, 4px rounded at the data end, square at the baseline. */
export const barProps = {
  maxBarSize: 24,
  radius: [4, 4, 0, 0] as [number, number, number, number],
  // No grow-in animation: a resize (or printing) would replay it and show empty charts.
  isAnimationActive: false,
};

export const REPORT_TABS = [
  { id: "savings", label: "Savings" },
  { id: "loans", label: "Loans" },
  { id: "shares", label: "Shares" },
  { id: "dividends", label: "Dividends" },
  { id: "member-activity", label: "Member Activity" },
] as const;
export type ReportTab = (typeof REPORT_TABS)[number]["id"];

const PRESET_IDS = ["month", "3m", "6m", "12m", "ytd", "last-year", "custom"] as const;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

export type ReportSearch = { tab?: ReportTab; period?: Preset; from?: string; to?: string };

/** Report filters live in the address, so a report can be bookmarked or shared. */
export const validateReportSearch = (search: Record<string, unknown>): ReportSearch => ({
  tab: REPORT_TABS.some((t) => t.id === search.tab) ? (search.tab as ReportTab) : undefined,
  period: PRESET_IDS.includes(search.period as Preset) ? (search.period as Preset) : undefined,
  from: isDate(search.from) ? search.from : undefined,
  to: isDate(search.to) ? search.to : undefined,
});

/** The range the filters describe: a custom one from the address, or a preset (12 months by default). */
export function reportRange(search: ReportSearch, today: string): { period: Preset; range: Range } {
  if (search.period === "custom" && search.from && search.to)
    return { period: "custom", range: { from: search.from, to: search.to } };
  const period = !search.period || search.period === "custom" ? "12m" : search.period;
  return { period, range: presetRange(period, today) };
}
