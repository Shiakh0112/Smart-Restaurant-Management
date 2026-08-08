"use client";

// RESPONSIBILITY: Admin Stock Inventory page shell.
// Shows low stock + expiry alert banners, then AdminInventoryTable.
// DATA FLOW: useAdminInventory → AdminInventoryTable → UI

import { useEffect, useState } from "react";
import { AlertTriangle, AlertCircle } from "lucide-react";
import { useAdminInventory } from "@/hooks/useAdminInventory";
import { AdminInventoryTable } from "@/components/Admin/AdminInventoryTable";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Stock Inventory"                          as const;
const PAGE_SUBTITLE = "Monitor stock levels, thresholds, and expiry dates" as const;
const SKELETON_ROWS = 6                                          as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminInventoryPage() {
  const [isMounted, setIsMounted] = useState(false);

  // Deps: [] — run once on mount only
  useEffect(() => { setIsMounted(true); }, []);

  const { inventoryItems, lowStockItems, expiringItems, updateStock } = useAdminInventory();

  // ── Skeleton ──────────────────────────────────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <InventoryPageHeader />
        <div className="flex flex-col gap-2">
          {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
            <div key={i} className="skeleton h-12 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <InventoryPageHeader />

      {/* Low stock alert banner */}
      {lowStockItems.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-warning bg-warning-bg px-4 py-3">
          <AlertTriangle size={16} className="shrink-0 text-warning" />
          <p className="text-[13px] font-medium text-warning">
            {lowStockItems.length} item{lowStockItems.length > 1 ? "s" : ""} below threshold:{" "}
            {lowStockItems.map((i) => i.name).join(", ")}
          </p>
        </div>
      )}

      {/* Expiry alert banner */}
      {expiringItems.length > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-danger bg-danger-bg px-4 py-3">
          <AlertCircle size={16} className="shrink-0 text-danger" />
          <p className="text-[13px] font-medium text-danger">
            {expiringItems.length} item{expiringItems.length > 1 ? "s" : ""} expiring soon:{" "}
            {expiringItems.map((i) => i.name).join(", ")}
          </p>
        </div>
      )}

      <AdminInventoryTable
        inventoryItems={inventoryItems}
        onUpdateStock={updateStock}
      />
    </div>
  );
}

// RESPONSIBILITY: Static page header.
function InventoryPageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
      <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
    </div>
  );
}
