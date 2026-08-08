"use client";

// RESPONSIBILITY: Reports & Analytics page shell.
// Composes ReportsSummaryCards + ReportsRevenueChart + ReportsTopItemsTable.
// All data logic delegated to useReports hook.
// isMounted guard prevents SSR/client hydration mismatch.
// DATA FLOW: useReports → summary + topItems + dailyRevenue
//            → ReportsSummaryCards + ReportsRevenueChart + ReportsTopItemsTable → UI

import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import { useReports } from "@/hooks/useReports";
import { ReportsSummaryCards } from "@/components/Reports/ReportsSummaryCards";
import { ReportsRevenueChart } from "@/components/Reports/ReportsRevenueChart";
import { ReportsTopItemsTable } from "@/components/Reports/ReportsTopItemsTable";
import type { ReportsPeriod } from "@/components/Reports/ReportsTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Reports & Analytics"                    as const;
const PAGE_SUBTITLE = "Sales performance and revenue insights" as const;

const PERIOD_TABS: { label: string; value: ReportsPeriod }[] = [
  { label: "Today",      value: "TODAY" },
  { label: "This Week",  value: "WEEK"  },
  { label: "This Month", value: "MONTH" },
  { label: "All Time",   value: "ALL"   },
] as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  // isMounted guard — prevents SSR/client hydration mismatch
  // Deps: [] — run once on mount only
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rule 6: All data + calculation logic in hook — page is pure shell
  const { summary, topItems, dailyRevenue, period, setPeriod, exportCsv } = useReports();

  // ── Skeleton — shown before client mounts ─────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <ReportsPageHeader period={period} onPeriodChange={setPeriod} onExport={exportCsv} />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton h-24 rounded-lg" />
          ))}
        </div>
        <div className="skeleton h-64 rounded-lg" />
        <div className="skeleton h-72 rounded-lg" />
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      <ReportsPageHeader period={period} onPeriodChange={setPeriod} onExport={exportCsv} />

      {/* KPI Summary Cards */}
      <ReportsSummaryCards summary={summary} />

      {/* Revenue Trend Chart — last 30 days (always full range) */}
      <ReportsRevenueChart dailyRevenue={dailyRevenue} />

      {/* Top Items Table — scoped to selected period */}
      <ReportsTopItemsTable topItems={topItems} />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Page header with title, period tabs, and Export CSV button.
interface ReportsPageHeaderProps {
  period: ReportsPeriod;
  onPeriodChange: (p: ReportsPeriod) => void;
  onExport: () => void;
}

function ReportsPageHeader({ period, onPeriodChange, onExport }: ReportsPageHeaderProps) {
  return (
    <div className="flex flex-col gap-4">
      {/* Title row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
          <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
        </div>

        {/* Export CSV button */}
        <button
          onClick={onExport}
          className="flex shrink-0 items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-text-primary hover:bg-primary-subtle"
        >
          <Download size={15} />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
      </div>

      {/* Period selector tabs */}
      <div className="flex gap-1 rounded-lg border border-border bg-card p-1">
        {PERIOD_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onPeriodChange(tab.value)}
            className={`flex-1 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
              period === tab.value
                ? "bg-primary text-white"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
