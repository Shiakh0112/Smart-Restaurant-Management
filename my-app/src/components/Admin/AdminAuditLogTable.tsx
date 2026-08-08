"use client";

// RESPONSIBILITY: Audit log data table with action badge colors, search filter,
// and pagination (10 rows per page). Sorted newest first.
// Pure display component — no localStorage access.
// DATA FLOW: admin/audit/page.tsx → AdminAuditLogTable → UI

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { formatDateTime } from "@/lib/formatters";
import type { AdminAuditLogTableProps } from "@/components/Admin/AdminTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_SIZE = 10 as const;

const ACTION_BADGE_STYLES: Record<string, string> = {
  CHECKOUT_COMPLETED: "bg-success-bg text-success",
  DISCOUNT_APPLIED:   "bg-warning-bg text-warning",
  ITEM_VOID:          "bg-danger-bg text-danger",
  VOID_REQUESTED:     "bg-danger-bg text-danger",
  LOYALTY_REDEEMED:   "bg-info-bg text-info",
  STOCK_TOGGLE:       "bg-warning-bg text-warning",
  SHIFT_OPENED:       "bg-info-bg text-info",
  SHIFT_CLOSED:       "bg-success-bg text-success",
} as const;

const DEFAULT_BADGE = "bg-card text-text-secondary" as const;

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Audit log table — sorted newest first, searchable by action type,
 * paginated at 10 rows per page.
 */
export function AdminAuditLogTable({ auditLogs }: AdminAuditLogTableProps) {
  const [search,      setSearch]      = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Sort newest first, then filter by search
  // Deps: auditLogs, search
  const filtered = useMemo(() => {
    const sorted = [...auditLogs].sort((a, b) => b.timestamp - a.timestamp);
    if (!search.trim()) return sorted;
    const q = search.trim().toUpperCase();
    return sorted.filter(
      (log) =>
        log.action.toUpperCase().includes(q) ||
        log.details.toUpperCase().includes(q) ||
        log.userRole.toUpperCase().includes(q)
    );
  }, [auditLogs, search]);

  const totalPages  = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage    = Math.min(currentPage, totalPages);
  const pageStart   = (safePage - 1) * PAGE_SIZE;
  const pageRows    = filtered.slice(pageStart, pageStart + PAGE_SIZE);

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.target.value);
    setCurrentPage(1); // reset to page 1 on new search
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (auditLogs.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-text-secondary">
        <p className="text-sm">No audit log entries yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">

      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={handleSearchChange}
        placeholder="Search by action, details, or role…"
        className="w-full max-w-sm rounded-lg border border-border bg-input px-3 py-2 text-[13px] text-text-primary placeholder:text-text-disabled focus:border-border-focus focus:outline-none"
      />

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-primary/5">
              {["Timestamp", "Action", "Details", "User Role"].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-text-secondary"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pageRows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[13px] text-text-secondary">
                  No results for &quot;{search}&quot;
                </td>
              </tr>
            ) : (
              pageRows.map((log) => {
                const badgeStyle = ACTION_BADGE_STYLES[log.action] ?? DEFAULT_BADGE;
                return (
                  <tr
                    key={log.id}
                    className="border-b border-border last:border-0 odd:bg-card even:bg-page hover:bg-primary/5 transition-colors"
                  >
                    <td className="px-4 py-3 text-[12px] text-text-secondary whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${badgeStyle}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[12px] text-text-secondary max-w-xs">
                      {log.details}
                    </td>
                    <td className="px-4 py-3 text-[12px] font-medium text-text-primary">
                      {log.userRole}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-[12px] text-text-secondary">
            Showing {pageStart + 1}–{Math.min(pageStart + PAGE_SIZE, filtered.length)} of {filtered.length}
          </p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="rounded-lg p-1.5 text-text-secondary hover:bg-card disabled:opacity-30 transition-colors"
              aria-label="Previous page"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-[13px] font-medium text-text-primary">
              {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="rounded-lg p-1.5 text-text-secondary hover:bg-card disabled:opacity-30 transition-colors"
              aria-label="Next page"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
