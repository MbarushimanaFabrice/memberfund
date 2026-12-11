import type { Plan, PublicStats } from "@/lib/api/types";

export type StatCardValue = { label: string; value: number; suffix: string; prefix?: string };

export function statCards(stats: PublicStats | undefined): StatCardValue[] {
  const savings = stats?.totalSavings ?? 0;
  const millions = savings >= 1_000_000;
  return [
    { label: "Active Members", value: stats?.activeMembers ?? 0, suffix: "" },
    {
      label: "Total Savings",
      value: millions ? Math.floor(savings / 1_000_000) : savings,
      suffix: millions ? "M+" : "",
      prefix: "RWF ",
    },
    { label: "Repayment Rate", value: Math.round(stats?.repaymentRate ?? 0), suffix: "%" },
    { label: "Cooperatives", value: stats?.cooperatives ?? 0, suffix: "" },
  ];
}

const FEATURES: Record<string, string> = {
  savings: "Savings management",
  "reports.basic": "Basic reports",
  loans: "Loan module",
  shares: "Share module",
  "roles.custom": "Custom roles",
  "export.csv": "CSV & Excel export",
  dividends: "Dividend distribution",
  "export.pdf": "PDF reports",
  "analytics.advanced": "Advanced analytics",
  "branding.custom": "Custom branding",
  "api.access": "API access",
};

export const featureLabel = (key: string) => FEATURES[key] ?? key;

export function planCard(plan: Plan) {
  return {
    name: plan.name,
    price: plan.price,
    period: plan.price === 0 ? "Free forever" : "/ month",
    highlight: plan.highlight,
    cta: plan.trialDays > 0 ? `Start ${plan.trialDays}-day trial` : "Get started",
    features: [
      plan.maxMembers ? `Up to ${plan.maxMembers} members` : "Unlimited members",
      ...plan.features.map(featureLabel),
    ],
  };
}
