"use client";

// RESPONSIBILITY: All inventory management logic for the Admin module.
// Reads/writes INVENTORY from localStorage. Provides updateStock, and
// derived lowStockItems + expiringItems lists via useMemo.
// No JSX — pure logic hook consumed by admin/inventory/page.tsx.
// DATA FLOW: localStorage → useLocalStorage → useAdminInventory
//            → AdminInventoryTable + admin/inventory/page.tsx

import { useMemo, useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import type { AppInventoryItem } from "@/types/appTypes";
import type { UseAdminInventoryReturn } from "@/components/Admin/AdminTypes";

// ─── Constants (Rule 35: No magic strings / numbers) ─────────────────────────

const MS_PER_DAY          = 86_400_000 as const;
const EXPIRY_WARNING_DAYS = 3          as const;

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Manages inventory stock levels for the Admin module.
 * Derives lowStockItems and expiringItems via useMemo — no recalc on unrelated renders.
 *
 * @returns inventoryItems, lowStockItems, expiringItems, updateStock
 */
export function useAdminInventory(): UseAdminInventoryReturn {
  // Rule 61: No direct localStorage — hooks only
  const [inventoryItems, setInventoryItems] = useLocalStorage<AppInventoryItem[]>(
    STORAGE_KEYS.INVENTORY,
    []
  );

  // Items where currentStock < threshold
  // Deps: inventoryItems
  const lowStockItems = useMemo(
    () => inventoryItems.filter((item) => item.currentStock < item.threshold),
    [inventoryItems]
  );

  // Items expiring within EXPIRY_WARNING_DAYS days from today
  // Deps: inventoryItems
  const expiringItems = useMemo(() => {
    const now         = Date.now();
    const cutoffMs    = now + EXPIRY_WARNING_DAYS * MS_PER_DAY;
    const cutoffDate  = new Date(cutoffMs).toISOString().slice(0, 10); // "YYYY-MM-DD"
    const todayDate   = new Date(now).toISOString().slice(0, 10);
    return inventoryItems.filter(
      (item) => item.expiryDate >= todayDate && item.expiryDate <= cutoffDate
    );
  }, [inventoryItems]);

  /**
   * Updates the currentStock of an inventory item by id.
   *
   * @param id     - Inventory item id
   * @param newQty - New stock quantity
   */
  const updateStock = useCallback(
    (id: string, newQty: number) => {
      setInventoryItems((prev) =>
        prev.map((item) =>
          item.id === id ? { ...item, currentStock: newQty } : item
        )
      );
    },
    [setInventoryItems]
  );

  return { inventoryItems, lowStockItems, expiringItems, updateStock };
}
