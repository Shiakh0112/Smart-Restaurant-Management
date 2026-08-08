"use client";

// RESPONSIBILITY: Renders the grid of KOT cards for the Kitchen KDS.
// Sorts KOTs oldest-first (longest waiting at top-left).
// Shows empty state when no active KOTs match the current station filter.
// DATA FLOW: kitchen/page.tsx → KitchenKotGrid → KitchenKotCard → UI

import { useMemo } from "react";
import { UtensilsCrossed } from "lucide-react";
import { KitchenKotCard } from "./KitchenKotCard";
import type { KitchenKotGridProps } from "./KitchenTypes";

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Grid of KOT cards sorted oldest-first.
 * Responsive: 1 col → 2 col (sm) → 3 col (lg) → 4 col (xl).
 */
export function KitchenKotGrid({ kots, onStatusChange, onPrepTimeSet, savingKey }: KitchenKotGridProps) {
  // Rule 6: Sort logic in useMemo — not inline in JSX
  const sortedKots = useMemo(
    () => [...kots].sort((a, b) => a.timestamp - b.timestamp),
    [kots]
  );

  if (sortedKots.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-20 text-text-secondary">
        <UtensilsCrossed size={40} strokeWidth={1.5} />
        <p className="text-sm font-medium">No active KOTs for this station</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {sortedKots.map((kot) => (
        <KitchenKotCard
          key={kot.kotId}
          kot={kot}
          onStatusChange={onStatusChange}
          onPrepTimeSet={onPrepTimeSet}
          savingKey={savingKey}
        />
      ))}
    </div>
  );
}
