import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Download, Printer } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RangeFilter } from "@/components/reports/report-kit";
import { SavingsSection } from "@/components/reports/sections";
import { Button } from "@/components/ui/button";
import { useToday } from "@/lib/api/hooks";
import { useCan } from "@/lib/auth/session";
import { runExport } from "@/lib/files";
import { pageHead } from "@/lib/page-head";
import { formatDay, reportRange, type ReportSearch, validateReportSearch } from "@/lib/reports";

export const Route = createFileRoute("/secretary/reports")({
  validateSearch: validateReportSearch,
  head: () => pageHead("Savings Report", "Savings collected by the cooperative."),
  component: SavingsReport,
});

function SavingsReport() {
  const can = useCan();
  const today = useToday();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { period, range } = reportRange(search, today);
  const valid = range.from <= range.to;
  const setSearch = (next: Partial<ReportSearch>) =>
    void navigate({ search: (prev) => ({ ...prev, ...next }), replace: true });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Savings Report"
        description={`${formatDay(range.from)} – ${formatDay(range.to)} · compared with the period of the same length before it.`}
      >
        {can("reports.export") && (
          <Button
            variant="export"
            className="print:hidden"
            disabled={!valid}
            onClick={() => runExport("/coop/reports/savings/export", { ...range, format: "pdf" })}
          >
            <Download className="size-4" /> Export PDF
          </Button>
        )}
        <Button variant="outline" className="print:hidden" onClick={() => window.print()}>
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
      {valid && <SavingsSection range={range} />}
    </div>
  );
}
