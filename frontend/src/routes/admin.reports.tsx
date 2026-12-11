import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeFilter } from "@/components/reports/report-kit";
import {
  ActivitySection,
  DividendsSection,
  LoansSection,
  SavingsSection,
  SharesSection,
} from "@/components/reports/sections";
import { Button } from "@/components/ui/button";
import { useToday } from "@/lib/api/hooks";
import { useCan } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { pageHead } from "@/lib/page-head";
import {
  formatDay,
  REPORT_TABS as tabs,
  reportRange,
  type ReportSearch,
  validateReportSearch,
} from "@/lib/reports";

export const Route = createFileRoute("/admin/reports")({
  validateSearch: validateReportSearch,
  head: () => pageHead("Reports", "Cooperative-level financial insights and exports."),
  component: ReportsPage,
});

function ReportsPage() {
  const can = useCan();
  const today = useToday();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const tab = search.tab ?? "savings";
  const { period, range } = reportRange(search, today);
  const [format, setFormat] = useState("pdf");
  const valid = range.from <= range.to;

  const setSearch = (next: Partial<ReportSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports"
        description={`${formatDay(range.from)} – ${formatDay(range.to)} · compared with the period of the same length before it.`}
      >
        {can("reports.export") && (
          <div className="flex items-center gap-2 print:hidden">
            <select
              aria-label="Export format"
              className="h-9 rounded-md border bg-background px-3 text-sm"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
            >
              <option value="pdf">PDF</option>
              <option value="xlsx">Excel</option>
              <option value="csv">CSV</option>
            </select>
            <Button
              variant="export"
              size="sm"
              disabled={!valid}
              onClick={() => runExport(`/coop/reports/${tab}/export`, { ...range, format })}
            >
              <Download className="size-4" /> Export
            </Button>
          </div>
        )}
        <Button variant="outline" size="sm" className="print:hidden" onClick={() => window.print()}>
          <Printer className="size-4" /> Print
        </Button>
      </PageHeader>

      <RangeFilter
        preset={period}
        range={range}
        today={today}
        onChange={(preset, next) =>
          setSearch(
            preset === "custom"
              ? { period: "custom", from: next.from, to: next.to }
              : { period: preset, from: undefined, to: undefined },
          )
        }
      />

      <div className="border-b flex gap-1 overflow-x-auto print:hidden" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setSearch({ tab: t.id })}
            className={`px-4 py-2.5 text-sm border-b-2 -mb-px whitespace-nowrap transition-colors ${tab === t.id ? "border-primary text-primary font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {valid && (
        <>
          {tab === "savings" && <SavingsSection range={range} />}
          {tab === "loans" && <LoansSection range={range} />}
          {tab === "shares" && <SharesSection range={range} />}
          {tab === "dividends" && <DividendsSection range={range} />}
          {tab === "member-activity" && <ActivitySection range={range} />}
        </>
      )}
    </div>
  );
}
