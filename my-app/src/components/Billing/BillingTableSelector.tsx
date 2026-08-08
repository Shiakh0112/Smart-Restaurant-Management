"use client";

// RESPONSIBILITY: Renders the left panel list of BILLING_PENDING tables.
// Each row shows table number, section badge, and relative order time.
// Selected table gets a primary border highlight.
// Empty state shown when no tables are pending billing.
// DATA FLOW: billing/page.tsx → BillingTableSelector → onSelect → useBillingOrder

import { Clock, UtensilsCrossed } from "lucide-react";
import { formatRelativeTime } from "@/lib/formatters";
import type { BillingTableSelectorProps } from "@/components/Billing/BillingTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const SECTION_BADGE_CLASS: Record<string, string> = {
  Dining:  "bg-info-bg text-info",
  AC:      "bg-primary-subtle text-primary",
  Outdoor: "bg-success-bg text-success",
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Left panel — list of BILLING_PENDING tables for cashier to select.
 * Clicking a row calls onSelect(tableId).
 * Selected row has primary border + subtle background.
 */
export function BillingTableSelector({
  tables,
  selectedTableId,
  onSelect,
}: BillingTableSelectorProps) {

  // ── Empty state ────────────────────────────────────────────────────────────
  if (tables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-16 text-text-secondary">
        <UtensilsCrossed size={36} strokeWidth={1.5} />
        <p className="text-sm font-medium">No tables pending billing</p>
        <p className="text-[12px] text-text-disabled">
          Waiter must tap &quot;Send to Bill&quot; first
        </p>
      </div>
    );
  }

  // ── Table list ─────────────────────────────────────────────────────────────
  return (
    <ul className="flex flex-col gap-2">
      {tables.map(({ table, order }) => {
        const isSelected   = table.id === selectedTableId;
        const sectionBadge = SECTION_BADGE_CLASS[table.section] ?? "bg-card text-text-secondary";
        // Oldest KOT timestamp = order start time
        const orderStartTs = order.kots.length > 0
          ? Math.min(...order.kots.map((k) => k.timestamp))
          : Date.now();

        function handleClick() {
          onSelect(table.id);
        }

        return (
          <li key={table.id}>
            <button
              onClick={handleClick}
              aria-pressed={isSelected}
              aria-label={`Select table ${table.tableNumber}`}
              className={[
                "w-full rounded-lg border px-4 py-3 text-left",
                "transition-all duration-150",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page",
                isSelected
                  ? "border-primary bg-primary-subtle"
                  : "border-border bg-card hover:border-text-secondary",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-3">
                {/* Left: table number + section */}
                <div className="flex flex-col gap-1">
                  <span className="text-[15px] font-bold text-text-primary">
                    Table {table.tableNumber}
                  </span>
                  <span
                    className={[
                      "w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      sectionBadge,
                    ].join(" ")}
                  >
                    {table.section}
                  </span>
                </div>

                {/* Right: order time */}
                <div className="flex items-center gap-1 text-[11px] text-text-secondary">
                  <Clock size={11} />
                  <span>{formatRelativeTime(orderStartTs)}</span>
                </div>
              </div>

              {/* KOT count sub-line */}
              <p className="mt-1.5 text-[11px] text-text-secondary">
                {order.kots.length} KOT{order.kots.length !== 1 ? "s" : ""} &middot;{" "}
                {order.kots.reduce((sum, k) => sum + k.items.length, 0)} items
              </p>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
