"use client";

// RESPONSIBILITY: Renders the top-selling items data table with rank badges and pagination.
// Receives pre-sorted topItems array via props — no data fetching or sorting logic.
// DATA FLOW: useReports → reports/page.tsx → ReportsTopItemsTable → UI

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import type { ReportsTopItemsTableProps } from "@/components/Reports/ReportsTypes";

// ─── Constants (Rule 35: No magic strings / numbers) ─────────────────────────

const ROWS_PER_PAGE = 10 as const;

const RANK_STYLES: Record<number, string> = {
  1: "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30",
  2: "bg-slate-400/20 text-slate-300 border border-slate-400/30",
  3: "bg-orange-600/20 text-orange-400 border border-orange-600/30",
} as const;

const RANK_LABELS: Record<number, string> = {
  1: "🥇",
  2: "🥈",
  3: "🥉",
} as const;

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Paginated table of top-selling menu items.
 * Top 3 rows show gold/silver/bronze rank badges.
 * Columns: Rank | Item Name | Category | Qty Sold | Revenue
 *
 * @param topItems - Pre-sorted array of ReportsTopItem from useReports
 */
export function ReportsTopItemsTable({ topItems }: ReportsTopItemsTableProps) {
  const [page, setPage] = useState(0);

  const totalPages  = Math.max(1, Math.ceil(topItems.length / ROWS_PER_PAGE));
  const pageItems   = topItems.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE);

  function handlePrev(): void {
    setPage((p) => Math.max(0, p - 1));
  }

  function handleNext(): void {
    setPage((p) => Math.min(totalPages - 1, p + 1));
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (topItems.length === 0) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <p className="text-[12px] font-semibold uppercase tracking-wide text-text-secondary">
          Top Selling Items
        </p>
        <div className="flex flex-col items-center gap-2 py-10 text-text-secondary">
          <p className="text-sm">No sales data for this period</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
      <p className="text-[12px] font-semibold uppercase tracking-wide text-text-secondary">
        Top Selling Items
      </p>

      {/* Table — horizontally scrollable on mobile */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="pb-2 text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                Rank
              </th>
              <th className="pb-2 text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                Item Name
              </th>
              <th className="hidden pb-2 text-left text-[11px] font-semibold uppercase tracking-wide text-text-secondary sm:table-cell">
                Category
              </th>
              <th className="pb-2 text-right text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                Qty Sold
              </th>
              <th className="pb-2 text-right text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                Revenue
              </th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((item, idx) => {
              const globalRank = page * ROWS_PER_PAGE + idx + 1;
              const rankStyle  = RANK_STYLES[globalRank];
              const rankLabel  = RANK_LABELS[globalRank];

              return (
                <tr
                  key={item.itemId}
                  className="border-b border-border/50 last:border-0 hover:bg-primary-subtle/30"
                >
                  <td className="py-3 pr-3">
                    {rankStyle !== undefined ? (
                      <span
                        className={`inline-flex items-center rounded px-2 py-0.5 text-[12px] font-bold ${rankStyle}`}
                      >
                        {rankLabel} {globalRank}
                      </span>
                    ) : (
                      <span className="text-[13px] font-medium text-text-secondary">
                        {globalRank}
                      </span>
                    )}
                  </td>
                  <td className="py-3 pr-3 font-medium text-text-primary">{item.name}</td>
                  <td className="hidden py-3 pr-3 text-text-secondary sm:table-cell">
                    {item.category}
                  </td>
                  <td className="py-3 pr-3 text-right text-text-primary">{item.totalQty}</td>
                  <td className="py-3 text-right font-semibold text-text-primary">
                    {formatCurrency(item.totalRevenue)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-3">
          <p className="text-[12px] text-text-secondary">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={handlePrev}
              disabled={page === 0}
              aria-label="Previous page"
              className="flex h-7 w-7 items-center justify-center rounded border border-border text-text-secondary hover:bg-primary-subtle disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={handleNext}
              disabled={page === totalPages - 1}
              aria-label="Next page"
              className="flex h-7 w-7 items-center justify-center rounded border border-border text-text-secondary hover:bg-primary-subtle disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
