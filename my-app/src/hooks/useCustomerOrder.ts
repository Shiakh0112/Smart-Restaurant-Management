"use client";

// RESPONSIBILITY: All Customer QR Self-Ordering logic.
// Reads table param from URL, loads menu, manages cart, submits KOT to kitchen,
// polls live order status, and writes feedback to localStorage.
// No JSX — pure logic hook consumed by customer/page.tsx.
// DATA FLOW: URL(?table) + localStorage → useCustomerOrder → customer/page.tsx → Customer* components

import { useState, useCallback, useEffect, useMemo } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import type { AppMenuItem, AppOrder, AppTable, AppFeedback } from "@/types/appTypes";
import type {
  CustomerCartItem,
  CustomerPageView,
  UseCustomerOrderReturn,
} from "@/components/Customer/CustomerTypes";

// ─── Constants (Rule 35: No magic strings / numbers) ─────────────────────────

const STATUS_POLL_INTERVAL_MS = 5_000 as const;
const STATUS_ACTIVE           = "ACTIVE"    as const;
const STATUS_COMPLETED        = "COMPLETED" as const;
const STATUS_AVAILABLE        = "AVAILABLE" as const;
const STATUS_OCCUPIED         = "OCCUPIED"  as const;
const KOT_STATUS_PENDING      = "PENDING"   as const;
const STATION_KITCHEN         = "Kitchen"   as const;
const STATION_BAR             = "Bar"       as const;
const STATION_BAKERY          = "Bakery"    as const;
const ROLE_CUSTOMER           = "WAITER"    as const; // closest role for audit

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

/**
 * Reads the `table` query param from the current URL.
 * Returns empty string if not found or SSR context.
 */
function readTableParam(): string {
  if (typeof window === "undefined") return "";
  const params = new URLSearchParams(window.location.search);
  return params.get("table") ?? "";
}

/**
 * Generates a short unique ID for KOT / order / feedback entries.
 */
function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Derives the overall order phase from all KOT item statuses.
 * READY   — all visible items are READY
 * COOKING — at least one item is COOKING
 * RECEIVED — all items still PENDING
 */
function deriveOrderPhase(order: AppOrder): "RECEIVED" | "COOKING" | "READY" {
  const allItems = order.kots.flatMap((k) => k.items);
  const visible  = allItems.filter((i) => i.status !== "VOIDED");

  if (visible.length === 0) return "RECEIVED";

  const allReady   = visible.every((i) => i.status === "READY");
  const anyCooking = visible.some((i) => i.status === "COOKING" || i.status === "READY");

  if (allReady)   return "READY";
  if (anyCooking) return "COOKING";
  return "RECEIVED";
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Manages the full Customer QR self-ordering flow:
 * menu browsing → cart → KOT submission → live status polling → feedback.
 *
 * @returns tableNumber, menuItems, cart, activeOrder, pageView, handlers
 */
export function useCustomerOrder(): UseCustomerOrderReturn {
  // Rule 61: No direct localStorage — hooks only
  const [menuItems]              = useLocalStorage<AppMenuItem[]>(STORAGE_KEYS.MENU,      []);
  const [orders, setOrders]      = useLocalStorage<AppOrder[]>  (STORAGE_KEYS.ORDERS,    []);
  const [tables, setTables]      = useLocalStorage<AppTable[]>  (STORAGE_KEYS.TABLES,    []);
  const [feedbacks, setFeedbacks]= useLocalStorage<AppFeedback[]>(STORAGE_KEYS.FEEDBACKS, []);

  const [cart,         setCart]         = useState<CustomerCartItem[]>([]);
  const [pageView,     setPageView]     = useState<CustomerPageView>("MENU");
  const [activeOrderId,setActiveOrderId]= useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isMounted,    setIsMounted]    = useState<boolean>(false);

  // Hydration guard — prevents SSR mismatch
  // Deps: [] — runs once on mount
  useEffect(() => { setIsMounted(true); }, []);

  const tableNumber = useMemo(() => readTableParam(), []);

  // Derive active order from orders array
  const activeOrder = useMemo((): AppOrder | null => {
    if (!activeOrderId) return null;
    return orders.find((o) => o.id === activeOrderId) ?? null;
  }, [orders, activeOrderId]);

  // ── Live status polling ────────────────────────────────────────────────────
  // Deps: activeOrderId, pageView — only poll when on ORDER_STATUS view
  useEffect(() => {
    if (pageView !== "ORDER_STATUS" || !activeOrderId) return;

    const interval = setInterval(() => {
      // useLocalStorage cross-tab sync handles the actual data refresh.
      // We just check if the order is now COMPLETED to advance the view.
      const currentOrder = orders.find((o) => o.id === activeOrderId);
      if (!currentOrder) return;

      const phase = deriveOrderPhase(currentOrder);
      if (phase === "READY" && currentOrder.status === STATUS_COMPLETED) {
        setPageView("FEEDBACK");
      }
    }, STATUS_POLL_INTERVAL_MS);

    return () => clearInterval(interval);
  // Deps: activeOrderId, pageView, orders — re-register when any changes
  }, [activeOrderId, pageView, orders]);

  // ── Cart Actions ───────────────────────────────────────────────────────────

  /**
   * Adds one unit of a menu item to the cart.
   * If item already in cart, increments qty by 1.
   *
   * @param itemId - AppMenuItem.id to add
   */
  const addToCart = useCallback((itemId: string) => {
    const menuItem = menuItems.find((m) => m.id === itemId);
    if (!menuItem || !menuItem.isAvailable) return;

    setCart((prev) => {
      const existing = prev.find((c) => c.itemId === itemId);
      if (existing) {
        return prev.map((c) =>
          c.itemId === itemId ? { ...c, qty: c.qty + 1 } : c
        );
      }
      const newItem: CustomerCartItem = {
        itemId,
        name:      menuItem.name,
        qty:       1,
        unitPrice: menuItem.price,
        notes:     "",
      };
      return [...prev, newItem];
    });
  }, [menuItems]);

  /**
   * Updates qty of a cart item by delta (+1 or -1).
   * Removes item if qty reaches 0.
   *
   * @param itemId - Cart item to update
   * @param delta  - +1 to increment, -1 to decrement
   */
  const updateQty = useCallback((itemId: string, delta: number) => {
    setCart((prev) => {
      const updated = prev.map((c) =>
        c.itemId === itemId ? { ...c, qty: c.qty + delta } : c
      );
      return updated.filter((c) => c.qty > 0);
    });
  }, []);

  /**
   * Updates the special notes for a cart item.
   *
   * @param itemId - Cart item to update
   * @param notes  - Free-text notes string
   */
  const updateNotes = useCallback((itemId: string, notes: string) => {
    setCart((prev) =>
      prev.map((c) => (c.itemId === itemId ? { ...c, notes } : c))
    );
  }, []);

  /**
   * Removes a cart item entirely by itemId.
   *
   * @param itemId - Cart item to remove
   */
  const removeFromCart = useCallback((itemId: string) => {
    setCart((prev) => prev.filter((c) => c.itemId !== itemId));
  }, []);

  // ── Order Submission ───────────────────────────────────────────────────────

  /**
   * Submits the cart as a new KOT in app_orders.
   * Groups items by kitchen station (Kitchen / Bar / Bakery).
   * Updates table status to OCCUPIED.
   * Pessimistic UI — isSubmitting blocks re-submission.
   */
  const submitOrder = useCallback(async (): Promise<void> => {
    if (isSubmitting || cart.length === 0 || !tableNumber) return;
    setIsSubmitting(true);

    const now     = Date.now();
    const orderId = generateId("cust-ord");

    // Group cart items by station
    const stationMap: Record<string, CustomerCartItem[]> = {
      [STATION_KITCHEN]: [],
      [STATION_BAR]:     [],
      [STATION_BAKERY]:  [],
    };

    for (const cartItem of cart) {
      const menuItem = menuItems.find((m) => m.id === cartItem.itemId);
      const station  = menuItem?.station ?? STATION_KITCHEN;
      stationMap[station].push(cartItem);
    }

    // Build KOTs — one per station that has items
    const kots = Object.entries(stationMap)
      .filter(([, items]) => items.length > 0)
      .map(([station, items]) => ({
        kotId:     generateId("cust-kot"),
        station:   station as AppOrder["kots"][number]["station"],
        items:     items.map((ci) => ({
          itemId: ci.itemId,
          qty:    ci.qty,
          notes:  ci.notes || undefined,
          status: KOT_STATUS_PENDING,
        })),
        timestamp: now,
      }));

    const newOrder: AppOrder = {
      id:           orderId,
      tableNumber,
      kots,
      prepTimeMins: 0,
      status:       STATUS_ACTIVE,
      customerInfo: null,
    };

    // Write order to localStorage
    setOrders((prev) => [...prev, newOrder]);

    // Update table status to OCCUPIED
    setTables((prev) =>
      prev.map((t) =>
        t.tableNumber === tableNumber
          ? { ...t, status: STATUS_OCCUPIED, currentOrderId: orderId }
          : t
      )
    );

    setActiveOrderId(orderId);
    setCart([]);
    setIsSubmitting(false);
    setPageView("ORDER_STATUS");
  }, [isSubmitting, cart, tableNumber, menuItems, setOrders, setTables]);

  // ── Feedback ───────────────────────────────────────────────────────────────

  /**
   * Writes a 5-star feedback entry to app_feedbacks.
   * Advances page to THANK_YOU view.
   *
   * @param rating  - 1–5 star rating
   * @param comment - Optional free-text comment
   */
  const submitFeedback = useCallback((rating: number, comment: string) => {
    const entry: AppFeedback = {
      id:          generateId("fb"),
      orderId:     activeOrderId,
      tableNumber,
      rating,
      comment,
      timestamp:   Date.now(),
    };
    setFeedbacks((prev) => [...prev, entry]);
    setPageView("THANK_YOU");
  }, [activeOrderId, tableNumber, setFeedbacks]);

  /**
   * Called when kitchen marks order READY — advances to FEEDBACK view.
   */
  const handleComplete = useCallback(() => {
    setPageView("FEEDBACK");
  }, []);

  return {
    tableNumber,
    menuItems,
    cart,
    activeOrder,
    pageView,
    isSubmitting,
    isMounted,
    addToCart,
    updateQty,
    updateNotes,
    removeFromCart,
    submitOrder,
    submitFeedback,
    handleComplete,
  };
}
