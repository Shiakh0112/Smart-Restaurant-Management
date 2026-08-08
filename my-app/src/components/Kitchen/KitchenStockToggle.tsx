"use client";

// RESPONSIBILITY: Renders the emergency stock toggle panel for the Kitchen KDS.
// Lists all menu items with an Available / Out-of-Stock toggle switch per row.
// Pessimistic UI — toggle disabled while the item is being saved.
// "Log Waste" button top-right opens KitchenWasteLogModal via onOpenWasteLog prop.
// DATA FLOW: useKitchenStock → KitchenStockToggle → toggleItemAvailability → localStorage

import { UtensilsCrossed, Trash2 } from "lucide-react";
import { useKitchenStock } from "@/hooks/useKitchenStock";
import type { KitchenStockToggleProps } from "@/components/Kitchen/KitchenTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const STATION_BADGE_CLASS: Record<string, string> = {
  Kitchen: "bg-warning-bg text-warning",
  Bar:     "bg-info-bg text-info",
  Bakery:  "bg-success-bg text-success",
};

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Emergency stock toggle panel.
 * Each menu item row has a toggle switch to flip isAvailable.
 * Disabled + dimmed while that specific item is being saved (pessimistic UI).
 */
export function KitchenStockToggle({ onOpenWasteLog }: KitchenStockToggleProps) {
  const { menuItems, togglingId, toggleItemAvailability } = useKitchenStock();

  // ── Empty state ────────────────────────────────────────────────────────────
  if (menuItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-text-secondary">
        <UtensilsCrossed size={40} strokeWidth={1.5} />
        <p className="text-sm font-medium">No menu items found</p>
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-4">
      {/* Header row: title + Log Waste button */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[12px] text-text-secondary">
          {menuItems.length} item{menuItems.length !== 1 ? "s" : ""} — toggle to mark out of stock instantly
        </p>
        <button
          onClick={onOpenWasteLog}
          aria-label="Open waste log form"
          className={[
            "flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5",
            "text-[12px] font-semibold text-text-secondary",
            "transition-colors duration-150 hover:border-danger hover:text-danger",
          ].join(" ")}
        >
          <Trash2 size={13} />
          Log Waste
        </button>
      </div>

      {/* Menu item list — mobile-first single column */}
      <ul className="flex flex-col gap-2">
        {menuItems.map((item) => {
          const isToggling  = togglingId === item.id;
          const badgeClass  = STATION_BADGE_CLASS[item.station] ?? "bg-card text-text-secondary";

          function handleToggle() {
            if (isToggling) return;
            toggleItemAvailability(item.id);
          }

          return (
            <li
              key={item.id}
              className={[
                "flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3",
                "transition-opacity duration-150",
                isToggling ? "opacity-50" : "opacity-100",
              ].join(" ")}
            >
              {/* Left: item name + station badge */}
              <div className="flex min-w-0 flex-col gap-1">
                <span className="truncate text-[13px] font-medium text-text-primary">
                  {item.name}
                </span>
                <span
                  className={[
                    "w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                    badgeClass,
                  ].join(" ")}
                >
                  {item.station}
                </span>
              </div>

              {/* Right: toggle switch */}
              <button
                role="switch"
                aria-checked={item.isAvailable}
                aria-label={`Toggle availability for ${item.name}`}
                disabled={isToggling}
                onClick={handleToggle}
                className={[
                  "relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page",
                  item.isAvailable ? "bg-success" : "bg-danger",
                  isToggling ? "cursor-not-allowed" : "cursor-pointer",
                ].join(" ")}
              >
                <span
                  className={[
                    "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200",
                    item.isAvailable ? "translate-x-5" : "translate-x-0.5",
                  ].join(" ")}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
