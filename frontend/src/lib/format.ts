/** Number of decimal places a currency uses. The API stores money in the smallest unit. */
const decimals = (currency: string) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions()
    .maximumFractionDigits ?? 2;

// Intl reports 2 decimals for RWF in some browsers, but the franc has none.
const exponent = (currency: string) => (currency === "RWF" ? 0 : decimals(currency));

export function formatMoney(minor: number, currency = "RWF") {
  const places = exponent(currency);
  const value = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  }).format(minor / 10 ** places);
  return `${currency} ${value}`;
}

export const toMinor = (major: string | number, currency = "RWF") =>
  Math.round(Number(major) * 10 ** exponent(currency));

export const toMajor = (minor: number, currency = "RWF") => minor / 10 ** exponent(currency);

export const formatRWF = (n: number) => formatMoney(Math.round(n), "RWF");

export const formatDate = (d: string | Date | null | undefined) => {
  if (!d) return "—";
  const dateOnly = typeof d === "string" && d.length === 10;
  return new Date(d).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    // A plain date has no time zone: don't let the browser shift it to the day before.
    ...(dateOnly ? { timeZone: "UTC" } : {}),
  });
};

export const formatDateTime = (d: string) =>
  new Date(d).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });

export const todayIn = (timeZone: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date());

const LABELS: Record<string, string> = {
  dividend_credit: "Dividend",
  loan_disbursement: "Loan",
  loan_repayment: "Repayment",
  reducing: "Reducing balance",
  savings_club: "Savings club",
  sacco: "SACCO",
  mobile_money: "Mobile money",
  savings_deduction: "Savings deduction",
  pro_rata_shares: "Pro-rata by shares",
  flat_per_member: "Flat per member",
  custom: "Custom amounts",
};

/** `paid_off` → `Paid Off`. */
export const label = (value: string) =>
  LABELS[value] ?? value.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

export const delta = (pct: number | null | undefined) =>
  pct === null || pct === undefined ? undefined : `${pct > 0 ? "+" : ""}${pct}%`;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
