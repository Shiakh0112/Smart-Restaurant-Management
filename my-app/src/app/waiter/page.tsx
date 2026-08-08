"use client";

// RESPONSIBILITY: Waiter / Floor Captain page shell.
// Reads tables from localStorage, filters by section, passes to WaiterTableGrid.
// Manages section tab state and grid/floor-map view toggle.
// DATA FLOW: localStorage → useLocalStorage → filter → WaiterTableGrid → UI

import { useState, useEffect, useMemo } from "react";
import { LayoutGrid, Map } from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import { WaiterTableGrid } from "@/components/Waiter/WaiterTableGrid";
import { WaiterOrderModal } from "@/components/Waiter/WaiterOrderModal";
import { WaiterTableActionsDrawer } from "@/components/Waiter/WaiterTableActionsDrawer";
import type { AppTable } from "@/types/appTypes";
import type { WaiterViewMode, WaiterTableSection } from "@/components/Waiter/WaiterTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Waiter / Floor Captain" as const;
const PAGE_SUBTITLE = "Manage tables, take orders, and track floor status" as const;

const SECTION_TABS: WaiterTableSection[] = ["All", "Dining", "AC", "Outdoor"];

const SKELETON_COUNT = 8 as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function WaiterPage() {
  // Hydration guard — prevents SSR/client mismatch (same pattern as dashboard)
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rule 61: No direct localStorage — hook only
  const [tables] = useLocalStorage<AppTable[]>(STORAGE_KEYS.TABLES, []);

  // UI state
  const [activeSection, setActiveSection] = useState<WaiterTableSection>("All");
  const [viewMode, setViewMode]           = useState<WaiterViewMode>("grid");

  // Modal state — which table was clicked
  const [modalTableId, setModalTableId]         = useState<string>("");
  const [modalTableNumber, setModalTableNumber] = useState<string>("");
  const [isModalOpen, setIsModalOpen]           = useState(false);

  // Drawer state — occupied/billing-pending table actions
  const [drawerTableId, setDrawerTableId] = useState<string>("");
  const [isDrawerOpen, setIsDrawerOpen]   = useState(false);

  // Filtered tables — memoized (Rule 6: logic in hook/memo, not JSX)
  const filteredTables = useMemo(() => {
    if (activeSection === "All") return tables;
    return tables.filter((t) => t.section === activeSection);
  }, [tables, activeSection]);

  // Routing logic: occupied/billing-pending → actions drawer
  //                 available/reserved → order punching modal
  function handleTableClick(tableId: string) {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;

    const needsDrawer =
      table.status === "OCCUPIED" || table.status === "BILLING_PENDING";

    if (needsDrawer) {
      setDrawerTableId(table.id);
      setIsDrawerOpen(true);
    } else {
      setModalTableId(table.id);
      setModalTableNumber(table.tableNumber);
      setIsModalOpen(true);
    }
  }

  function handleModalClose() {
    setIsModalOpen(false);
  }

  function handleDrawerClose() {
    setIsDrawerOpen(false);
  }

  // Called from drawer — "Add Items" button opens order modal for same table
  function handleDrawerAddItems(tableId: string) {
    const table = tables.find((t) => t.id === tableId);
    if (!table) return;
    setModalTableId(table.id);
    setModalTableNumber(table.tableNumber);
    setIsModalOpen(true);
  }

  // ── Skeleton (before client mount) ────────────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <WaiterPageHeader />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <div key={i} className="skeleton h-28 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      <WaiterPageHeader />

      {/* Controls row: section tabs (left) + view toggle (right) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Section tabs — segmented control */}
        <div
          role="tablist"
          aria-label="Table sections"
          className="flex gap-1 rounded-lg border border-border bg-card p-1"
        >
          {SECTION_TABS.map((section) => (
            <button
              key={section}
              role="tab"
              aria-selected={activeSection === section}
              onClick={() => setActiveSection(section)}
              className={[
                "rounded-md px-3 py-1.5 text-[12px] font-semibold transition-colors duration-150",
                activeSection === section
                  ? "bg-primary text-white"
                  : "text-text-secondary hover:text-text-primary",
              ].join(" ")}
            >
              {section}
            </button>
          ))}
        </div>

        {/* View mode toggle */}
        <div
          role="group"
          aria-label="View mode"
          className="flex gap-1 rounded-lg border border-border bg-card p-1"
        >
          <ViewToggleButton
            label="Grid"
            icon={<LayoutGrid size={14} />}
            active={viewMode === "grid"}
            onClick={() => setViewMode("grid")}
          />
          <ViewToggleButton
            label="Floor Map"
            icon={<Map size={14} />}
            active={viewMode === "floor-map"}
            onClick={() => setViewMode("floor-map")}
          />
        </div>
      </div>

      {/* Table count summary */}
      <p className="text-[12px] text-text-secondary">
        {filteredTables.length} table{filteredTables.length !== 1 ? "s" : ""}{" "}
        {activeSection !== "All" ? `in ${activeSection}` : "across all sections"}
      </p>

      {/* Main grid / floor map */}
      <WaiterTableGrid
        tables={filteredTables}
        viewMode={viewMode}
        onTableClick={handleTableClick}
      />

      {/* Order punching modal — Feature 11 */}
      <WaiterOrderModal
        tableId={modalTableId}
        tableNumber={modalTableNumber}
        isOpen={isModalOpen}
        onClose={handleModalClose}
      />

      {/* Table actions drawer — Feature 12 */}
      <WaiterTableActionsDrawer
        tableId={drawerTableId}
        isOpen={isDrawerOpen}
        onClose={handleDrawerClose}
        onAddItems={handleDrawerAddItems}
      />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Static page title and subtitle only.
function WaiterPageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
      <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
    </div>
  );
}

// RESPONSIBILITY: Single view-toggle button (Grid or Floor Map).
interface ViewToggleButtonProps {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

function ViewToggleButton({ label, icon, active, onClick }: ViewToggleButtonProps) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={[
        "flex items-center gap-1.5 rounded-md px-3 py-1.5",
        "text-[12px] font-semibold transition-colors duration-150",
        active
          ? "bg-primary text-white"
          : "text-text-secondary hover:text-text-primary",
      ].join(" ")}
    >
      {icon}
      {label}
    </button>
  );
}
