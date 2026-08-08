"use client";

// RESPONSIBILITY: All Kitchen KDS data logic — reads orders + menu from localStorage,
// flattens KOTs, filters by station, updates item status with audio triggers,
// detects new KOT arrivals for bell, and sets prep time.
// No JSX — pure logic hook consumed by kitchen/page.tsx.
// DATA FLOW: localStorage → useLocalStorage → flattenKots → filter → kitchen/page.tsx → KitchenKotGrid

import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import { playKitchenBell, playReadyChime, playVoidAlert } from "@/lib/audioHelper";
import type { AppOrder, AppMenuItem, AppKotItem } from "@/types/appTypes";
import type {
  KitchenFlatKot,
  KitchenStationTab,
  UseKitchenKdsReturn,
} from "@/components/Kitchen/KitchenTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const ORDER_STATUS_ACTIVE = "ACTIVE" as const;

// Item statuses shown on KDS — VOIDED items are hidden
const VISIBLE_STATUSES: AppKotItem["status"][] = [
  "PENDING",
  "COOKING",
  "READY",
  "VOID_REQUESTED",
];

// ─── Pure Helpers (Rule 6: logic outside JSX) ─────────────────────────────────

/**
 * Flattens all active orders → KOTs into KitchenFlatKot[].
 * Excludes KOTs where every item is VOIDED.
 */
function flattenKots(orders: AppOrder[]): KitchenFlatKot[] {
  const result: KitchenFlatKot[] = [];

  for (const order of orders) {
    if (order.status !== ORDER_STATUS_ACTIVE) continue;

    for (const kot of order.kots) {
      const visibleItems = kot.items.filter((item) =>
        (VISIBLE_STATUSES as string[]).includes(item.status)
      );
      if (visibleItems.length === 0) continue;

      result.push({
        kotId:        kot.kotId,
        orderId:      order.id,
        tableNumber:  order.tableNumber,
        station:      kot.station,
        items:        visibleItems,
        timestamp:    kot.timestamp,
        prepTimeMins: order.prepTimeMins,
      });
    }
  }

  return result;
}

/**
 * Filters KitchenFlatKot[] by station tab.
 * "All" returns the full list unchanged.
 */
function filterByStation(
  kots: KitchenFlatKot[],
  tab: KitchenStationTab
): KitchenFlatKot[] {
  if (tab === "All") return kots;
  return kots.filter((k) => k.station === tab);
}

/**
 * Checks if any item in the new kots list has VOID_REQUESTED status
 * that wasn't present in the previous snapshot.
 */
function hasNewVoidRequest(
  prev: KitchenFlatKot[],
  next: KitchenFlatKot[]
): boolean {
  const prevVoidSet = new Set<string>();
  for (const kot of prev) {
    for (const item of kot.items) {
      if (item.status === "VOID_REQUESTED") {
        prevVoidSet.add(`${kot.kotId}-${item.itemId}`);
      }
    }
  }
  for (const kot of next) {
    for (const item of kot.items) {
      if (
        item.status === "VOID_REQUESTED" &&
        !prevVoidSet.has(`${kot.kotId}-${item.itemId}`)
      ) {
        return true;
      }
    }
  }
  return false;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Manages all Kitchen KDS state and actions.
 * Detects new KOT arrivals (bell), READY transitions (chime),
 * and VOID_REQUESTED appearances (alert).
 *
 * @param activeTab - Current station tab for filtering
 * @returns flatKots, filteredKots, handlers, savingKey, menuItemName
 */
export function useKitchenKds(activeTab: KitchenStationTab): UseKitchenKdsReturn {
  // Rule 61: No direct localStorage — hooks only
  const [orders, setOrders] = useLocalStorage<AppOrder[]>(STORAGE_KEYS.ORDERS, []);
  const [menuItems]         = useLocalStorage<AppMenuItem[]>(STORAGE_KEYS.MENU, []);

  // Pessimistic UI — which "kotId-itemId" is currently saving
  const [savingKey, setSavingKey] = useState<string>("");

  // Ref to track previous KOT count for new-arrival bell detection
  // Using ref (not state) so comparison doesn't trigger re-render
  const prevKotCountRef = useRef<number>(-1);

  // Ref to track previous flat kots for void detection
  const prevFlatKotsRef = useRef<KitchenFlatKot[]>([]);

  // Flatten all orders → KOTs (Rule 6: useMemo)
  const allFlatKots = useMemo(() => flattenKots(orders), [orders]);

  // Filter by active station tab
  const filteredKots = useMemo(
    () => filterByStation(allFlatKots, activeTab),
    [allFlatKots, activeTab]
  );

  // Menu item name lookup map — memoized
  const menuNameMap = useMemo(
    () => new Map(menuItems.map((m) => [m.id, m.name])),
    [menuItems]
  );

  /**
   * Returns display name for a menu item by ID.
   * Falls back to itemId if not found in menu.
   */
  const menuItemName = useCallback(
    (itemId: string): string => menuNameMap.get(itemId) ?? itemId,
    [menuNameMap]
  );

  // ── Audio: new KOT bell + void alert detection ─────────────────────────────
  // Runs when allFlatKots changes (cross-tab sync triggers this too)
  // Deps: allFlatKots — we compare count and void status against previous snapshot
  useEffect(() => {
    const currentCount = allFlatKots.length;

    // Skip on initial mount (prevKotCountRef starts at -1)
    if (prevKotCountRef.current === -1) {
      prevKotCountRef.current = currentCount;
      prevFlatKotsRef.current = allFlatKots;
      return;
    }

    // New KOT arrived — play bell
    if (currentCount > prevKotCountRef.current) {
      playKitchenBell();
    }

    // New VOID_REQUESTED item appeared — play alert
    if (hasNewVoidRequest(prevFlatKotsRef.current, allFlatKots)) {
      playVoidAlert();
    }

    prevKotCountRef.current = currentCount;
    prevFlatKotsRef.current = allFlatKots;
  }, [allFlatKots]);

  // ── Actions ────────────────────────────────────────────────────────────────

  /**
   * Updates a single KOT item's status in localStorage.
   * Plays audio based on new status.
   * Uses pessimistic UI — savingKey set during save, cleared after.
   */
  const updateKotItemStatus = useCallback(
    (
      orderId: string,
      kotId: string,
      itemId: string,
      newStatus: AppKotItem["status"]
    ) => {
      const key = `${kotId}-${itemId}`;
      setSavingKey(key);

      setOrders((prev) =>
        prev.map((order) => {
          if (order.id !== orderId) return order;
          return {
            ...order,
            kots: order.kots.map((kot) => {
              if (kot.kotId !== kotId) return kot;
              return {
                ...kot,
                items: kot.items.map((item) =>
                  item.itemId === itemId ? { ...item, status: newStatus } : item
                ),
              };
            }),
          };
        })
      );

      // Play audio based on new status
      if (newStatus === "READY") {
        playReadyChime();
      }

      setSavingKey("");
    },
    [setOrders]
  );

  /**
   * Sets the estimated prep time (minutes) on an order.
   */
  const setPrepTime = useCallback(
    (orderId: string, mins: number) => {
      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, prepTimeMins: mins } : order
        )
      );
    },
    [setOrders]
  );

  return {
    allFlatKots,
    filteredKots,
    menuItemName,
    savingKey,
    updateKotItemStatus,
    setPrepTime,
    menuItems,
  };
}
