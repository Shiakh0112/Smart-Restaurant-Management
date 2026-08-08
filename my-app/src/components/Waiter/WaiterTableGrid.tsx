"use client";

// RESPONSIBILITY: Renders the full grid or floor-map of WaiterTableCard components.
// Handles empty state. Switches layout based on viewMode prop.
// Pure layout component — no data fetching, no localStorage access.
// DATA FLOW: waiter/page.tsx → WaiterTableGrid → WaiterTableCard → UI

import { LayoutGrid } from "lucide-react";
import { WaiterTableCard } from "./WaiterTableCard";
import type { WaiterTableGridProps } from "./WaiterTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const EMPTY_STATE_MESSAGE = "No tables found for this section." as const;

// ─── Floor Map: fixed positions per table id ─────────────────────────────────
// Each entry: [left%, top%] — relative to the floor-map container.
// Tables not in this map fall back to auto-flow at bottom.

const FLOOR_MAP_POSITIONS: Record<string, [number, number]> = {
  "tbl-01": [5,  10],
  "tbl-02": [25, 10],
  "tbl-03": [45, 10],
  "tbl-04": [65, 10],
  "tbl-05": [5,  45],
  "tbl-06": [25, 45],
  "tbl-07": [45, 45],
  "tbl-08": [5,  75],
  "tbl-09": [30, 75],
  "tbl-10": [55, 75],
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Renders all table cards in either grid layout or floor-map layout.
 * Shows an empty state when no tables match the active section filter.
 */
export function WaiterTableGrid({
  tables,
  viewMode,
  onTableClick,
}: WaiterTableGridProps) {
  if (tables.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-card py-16 text-center">
        <LayoutGrid size={36} className="text-text-disabled" aria-hidden="true" />
        <p className="text-sm text-text-secondary">{EMPTY_STATE_MESSAGE}</p>
      </div>
    );
  }

  // ── Grid View ──────────────────────────────────────────────────────────────
  if (viewMode === "grid") {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {tables.map((table) => (
          <WaiterTableCard
            key={table.id}
            table={table}
            onTableClick={onTableClick}
          />
        ))}
      </div>
    );
  }

  // ── Floor Map View ─────────────────────────────────────────────────────────
  return (
    <div
      className="relative min-h-[420px] w-full overflow-hidden rounded-lg border border-border bg-card"
      aria-label="Floor map view"
      style={{
        backgroundImage:
          "radial-gradient(circle, var(--color-border) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }}
    >
      {tables.map((table) => {
        const pos = FLOOR_MAP_POSITIONS[table.id];

        // Tables without a fixed position stack at bottom-left
        const style: React.CSSProperties = pos
          ? { position: "absolute", left: `${pos[0]}%`, top: `${pos[1]}%` }
          : { position: "relative" };

        return (
          <div key={table.id} style={style} className="w-[120px]">
            <WaiterTableCard table={table} onTableClick={onTableClick} />
          </div>
        );
      })}
    </div>
  );
}
