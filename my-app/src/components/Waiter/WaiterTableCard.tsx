"use client";

// RESPONSIBILITY: Renders a single table card for the waiter floor view.
// Shows status badge, table number, section label, and active order info.
// Pure display component — no data fetching, no localStorage access.
// DATA FLOW: WaiterTableGrid → WaiterTableCard → UI

import { getBadgeConfig } from "@/config/statusBadgeConfig";
import type { WaiterTableCardProps } from "./WaiterTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const STATUS_WITH_ORDER = ["OCCUPIED", "BILLING_PENDING"] as const;

// ─── Status → card border color map (Rule 53: No ternary hell) ───────────────

const STATUS_BORDER_CLASS: Record<string, string> = {
  AVAILABLE:       "border-success/40",
  OCCUPIED:        "border-danger/40",
  BILLING_PENDING: "border-warning/40",
  RESERVED:        "border-info/40",
};

const STATUS_GLOW_CLASS: Record<string, string> = {
  AVAILABLE:       "",
  OCCUPIED:        "shadow-danger/10",
  BILLING_PENDING: "shadow-warning/10",
  RESERVED:        "shadow-info/10",
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Single table card for the waiter floor grid.
 * Displays status badge, table number, section, and order info when occupied.
 */
export function WaiterTableCard({ table, onTableClick }: WaiterTableCardProps) {
  const badge = getBadgeConfig(table.status);

  const borderClass = STATUS_BORDER_CLASS[table.status] ?? "border-border";
  const glowClass   = STATUS_GLOW_CLASS[table.status]   ?? "";

  const hasOrder = (STATUS_WITH_ORDER as readonly string[]).includes(table.status);

  function handleClick() {
    onTableClick(table.id);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onTableClick(table.id);
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Table ${table.tableNumber}, ${table.section}, ${badge.label}`}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={[
        "flex cursor-pointer flex-col gap-2 rounded-lg border bg-card p-3",
        "transition-all duration-200",
        "hover:scale-105 hover:shadow-lg",
        "focus-visible:ring-2 focus-visible:ring-primary",
        borderClass,
        glowClass,
      ].join(" ")}
    >
      {/* Status badge */}
      <span
        className={[
          "inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5",
          "text-[10px] font-semibold uppercase tracking-wide",
          badge.textColorClass,
          badge.bgColorClass,
        ].join(" ")}
      >
        {badge.label}
      </span>

      {/* Table number */}
      <p className="text-[20px] font-bold leading-none text-text-primary">
        {table.tableNumber}
      </p>

      {/* Section label */}
      <p className="text-[11px] text-text-secondary">{table.section}</p>

      {/* Active order info — only for OCCUPIED / BILLING_PENDING */}
      {hasOrder && table.currentOrderId !== null && (
        <p className="truncate text-[11px] font-medium text-text-secondary">
          Order: {table.currentOrderId}
        </p>
      )}
    </div>
  );
}
