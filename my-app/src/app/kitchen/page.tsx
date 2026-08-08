"use client";

// RESPONSIBILITY: Kitchen KDS page shell.
// Manages station tab state + stock/waste modal state.
// Delegates KDS data logic to useKitchenKds hook.
// Renders KitchenKotGrid for KOT tabs, KitchenStockToggle for Stock tab.
// DATA FLOW: useKitchenKds → filteredKots → KitchenKotGrid → KitchenKotCard → UI
//            useKitchenStock → KitchenStockToggle / KitchenWasteLogModal → UI

import { useState, useEffect, useMemo } from "react";
import { useKitchenKds } from "@/hooks/useKitchenKds";
import { KitchenKotGrid } from "@/components/Kitchen/KitchenKotGrid";
import { KitchenStockToggle } from "@/components/Kitchen/KitchenStockToggle";
import { KitchenWasteLogModal } from "@/components/Kitchen/KitchenWasteLogModal";
import type { KitchenStationTab } from "@/components/Kitchen/KitchenTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Kitchen KDS" as const;
const PAGE_SUBTITLE = "Live KOT feed — oldest orders first" as const;

const STATION_TABS: KitchenStationTab[] = ["All", "Kitchen", "Bar", "Bakery"];

const STATION_TAB_LABELS: Record<KitchenStationTab, string> = {
  All:     "All Stations",
  Kitchen: "Main Kitchen",
  Bar:     "Bar / Drinks",
  Bakery:  "Bakery / Desserts",
};

// "Stock" is a separate view tab — not a KitchenStationTab
const STOCK_TAB_KEY = "Stock" as const;
type PageTab = KitchenStationTab | typeof STOCK_TAB_KEY;

const SKELETON_COUNT = 4 as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function KitchenPage() {
  // Hydration guard — prevents SSR/client mismatch
  const [isMounted, setIsMounted] = useState(false);

  // Deps: [] — run once on mount only
  useEffect(() => {
    setIsMounted(true);
  }, []);

  const [activeTab, setActiveTab] = useState<PageTab>("All");

  // Waste log modal state — managed here, passed down as props
  const [isWasteModalOpen, setIsWasteModalOpen] = useState(false);

  // Rule 6: All data logic in hook — page is pure shell
  // KDS hook only runs when a station tab is active (not Stock tab)
  const activeStationTab: KitchenStationTab =
    activeTab === STOCK_TAB_KEY ? "All" : activeTab;

  const {
    allFlatKots,
    filteredKots,
    savingKey,
    updateKotItemStatus,
    setPrepTime,
  } = useKitchenKds(activeStationTab);

  // KOT count per station tab — for badges (Rule 6: useMemo)
  const kotCounts = useMemo(() => {
    const counts: Record<KitchenStationTab, number> = {
      All:     allFlatKots.length,
      Kitchen: 0,
      Bar:     0,
      Bakery:  0,
    };
    for (const kot of allFlatKots) {
      counts[kot.station] = (counts[kot.station] ?? 0) + 1;
    }
    return counts;
  }, [allFlatKots]);

  // ── Skeleton ──────────────────────────────────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <KitchenPageHeader />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <div key={i} className="skeleton h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      <KitchenPageHeader />

      {/* Tab bar — station tabs + Stock tab */}
      <div
        role="tablist"
        aria-label="Kitchen views"
        className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1"
      >
        {/* Station tabs */}
        {STATION_TABS.map((tab) => (
          <button
            key={tab}
            role="tab"
            aria-selected={activeTab === tab}
            onClick={() => setActiveTab(tab)}
            className={[
              "flex items-center gap-1.5 rounded-md px-3 py-1.5",
              "text-[12px] font-semibold transition-colors duration-150",
              activeTab === tab
                ? "bg-primary text-white"
                : "text-text-secondary hover:text-text-primary",
            ].join(" ")}
          >
            {STATION_TAB_LABELS[tab]}
            {kotCounts[tab] > 0 && (
              <span
                className={[
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  activeTab === tab
                    ? "bg-white/20 text-white"
                    : "bg-danger-bg text-danger",
                ].join(" ")}
              >
                {kotCounts[tab]}
              </span>
            )}
          </button>
        ))}

        {/* Divider */}
        <span className="mx-1 self-center text-border">|</span>

        {/* Stock tab — separate view */}
        <button
          role="tab"
          aria-selected={activeTab === STOCK_TAB_KEY}
          onClick={() => setActiveTab(STOCK_TAB_KEY)}
          className={[
            "rounded-md px-3 py-1.5",
            "text-[12px] font-semibold transition-colors duration-150",
            activeTab === STOCK_TAB_KEY
              ? "bg-warning-bg text-warning"
              : "text-text-secondary hover:text-text-primary",
          ].join(" ")}
        >
          Stock & Waste
        </button>
      </div>

      {/* ── KOT view (station tabs) ── */}
      {activeTab !== STOCK_TAB_KEY && (
        <>
          <p className="text-[12px] text-text-secondary">
            {filteredKots.length} active KOT{filteredKots.length !== 1 ? "s" : ""}{" "}
            {activeTab !== "All"
              ? `at ${STATION_TAB_LABELS[activeTab]}`
              : "across all stations"}
          </p>
          <KitchenKotGrid
            kots={filteredKots}
            onStatusChange={(kotId, itemId, status) => {
              const kot = allFlatKots.find((k) => k.kotId === kotId);
              if (!kot) return;
              updateKotItemStatus(kot.orderId, kotId, itemId, status);
            }}
            onPrepTimeSet={setPrepTime}
            savingKey={savingKey}
          />
        </>
      )}

      {/* ── Stock & Waste view ── */}
      {activeTab === STOCK_TAB_KEY && (
        <KitchenStockToggle
          onOpenWasteLog={() => setIsWasteModalOpen(true)}
        />
      )}

      {/* Waste log modal — z-40, managed at page level */}
      <KitchenWasteLogModal
        isOpen={isWasteModalOpen}
        onClose={() => setIsWasteModalOpen(false)}
      />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Static page title and subtitle only.
function KitchenPageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
      <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
    </div>
  );
}
