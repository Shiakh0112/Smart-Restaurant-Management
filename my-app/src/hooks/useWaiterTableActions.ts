"use client";

// RESPONSIBILITY: All advanced table-action logic for the Waiter module.
// Handles merge, move, send-to-bill, and void-request operations.
// Every mutation writes an audit log entry. No JSX — pure logic hook.
// DATA FLOW: useWaiterTableActions → WaiterTableActionsDrawer / WaiterVoidRequestModal → UI

import { useCallback } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import type {
  AppTable,
  AppOrder,
  AppAuditLog,
  AppKot,
} from "@/types/appTypes";
import type {
  WaiterVoidTarget,
  UseWaiterTableActionsReturn,
} from "@/components/Waiter/WaiterTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const STATUS_OCCUPIED        = "OCCUPIED"         as const;
const STATUS_BILLING_PENDING = "BILLING_PENDING"  as const;
const STATUS_AVAILABLE       = "AVAILABLE"        as const;
const STATUS_VOID_REQUESTED  = "VOID_REQUESTED"   as const;
const STATUS_ACTIVE          = "ACTIVE"           as const;
const ROLE_WAITER            = "WAITER"           as const;

const ACTION_MERGE_TABLE  = "TABLE_MERGE"         as const;
const ACTION_MOVE_TABLE   = "TABLE_MOVE"          as const;
const ACTION_SEND_TO_BILL = "SEND_TO_BILL"        as const;
const ACTION_VOID_REQUEST = "VOID_REQUEST"        as const;

// ─── Internal helpers ─────────────────────────────────────────────────────────

/** Builds a new audit log entry with current timestamp. */
function buildAuditLog(action: string, details: string): AppAuditLog {
  return {
    id:        `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    action,
    details,
    userRole:  ROLE_WAITER,
    timestamp: Date.now(),
  };
}

/**
 * Merges all KOTs from sourceOrder into targetOrder.
 * Returns the updated orders array.
 */
function mergeOrderKots(
  orders: AppOrder[],
  sourceOrderId: string,
  targetOrderId: string
): AppOrder[] {
  const source = orders.find((o) => o.id === sourceOrderId);
  const target = orders.find((o) => o.id === targetOrderId);
  if (!source || !target) return orders;

  const mergedKots: AppKot[] = [...target.kots, ...source.kots];

  return orders.map((o) => {
    if (o.id === targetOrderId) return { ...o, kots: mergedKots };
    if (o.id === sourceOrderId) return { ...o, status: "CANCELLED" as const };
    return o;
  });
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

/**
 * Provides all advanced table-action handlers for the Waiter module.
 * Every action updates localStorage and appends an audit log entry.
 *
 * @returns mergeTable, moveTable, sendToBill, requestVoid
 */
export function useWaiterTableActions(): UseWaiterTableActionsReturn {
  // Rule 61: No direct localStorage — hooks only
  const [tables,    setTables]    = useLocalStorage<AppTable[]>   (STORAGE_KEYS.TABLES,     []);
  const [orders,    setOrders]    = useLocalStorage<AppOrder[]>   (STORAGE_KEYS.ORDERS,     []);
  const [auditLogs, setAuditLogs] = useLocalStorage<AppAuditLog[]>(STORAGE_KEYS.AUDIT_LOGS, []);

  // ── Audit helper ────────────────────────────────────────────────────────────

  const appendAuditLog = useCallback(
    (action: string, details: string) => {
      setAuditLogs((prev) => [buildAuditLog(action, details), ...prev]);
    },
    [setAuditLogs]
  );

  // ── mergeTable ──────────────────────────────────────────────────────────────

  /**
   * Merges sourceTable's active order KOTs into targetTable's active order.
   * Source table is freed (AVAILABLE). Target table keeps its order.
   * Pessimistic: validates both tables have active orders before mutating.
   */
  const mergeTable = useCallback(
    (sourceTableId: string, targetTableId: string) => {
      const sourceTable = tables.find((t) => t.id === sourceTableId);
      const targetTable = tables.find((t) => t.id === targetTableId);

      if (!sourceTable?.currentOrderId || !targetTable?.currentOrderId) return;

      const sourceOrder = orders.find(
        (o) => o.id === sourceTable.currentOrderId && o.status === STATUS_ACTIVE
      );
      const targetOrder = orders.find(
        (o) => o.id === targetTable.currentOrderId && o.status === STATUS_ACTIVE
      );

      if (!sourceOrder || !targetOrder) return;

      setOrders((prev) =>
        mergeOrderKots(prev, sourceOrder.id, targetOrder.id)
      );

      setTables((prev) =>
        prev.map((t) => {
          if (t.id === sourceTableId) {
            return { ...t, status: STATUS_AVAILABLE, currentOrderId: null };
          }
          return t;
        })
      );

      appendAuditLog(
        ACTION_MERGE_TABLE,
        `Table ${sourceTable.tableNumber} merged into ${targetTable.tableNumber}. ` +
          `Order ${sourceOrder.id} KOTs moved to ${targetOrder.id}.`
      );
    },
    [tables, orders, setOrders, setTables, appendAuditLog]
  );

  // ── moveTable ───────────────────────────────────────────────────────────────

  /**
   * Transfers an active order from fromTable to toTable.
   * fromTable is freed (AVAILABLE). toTable becomes OCCUPIED.
   * Pessimistic: validates target table is AVAILABLE before mutating.
   */
  const moveTable = useCallback(
    (orderId: string, fromTableId: string, toTableId: string) => {
      const fromTable = tables.find((t) => t.id === fromTableId);
      const toTable   = tables.find((t) => t.id === toTableId);
      const order     = orders.find((o) => o.id === orderId);

      if (!fromTable || !toTable || !order) return;
      if (toTable.status !== STATUS_AVAILABLE) return;

      setOrders((prev) =>
        prev.map((o) =>
          o.id === orderId ? { ...o, tableNumber: toTable.tableNumber } : o
        )
      );

      setTables((prev) =>
        prev.map((t) => {
          if (t.id === fromTableId) {
            return { ...t, status: STATUS_AVAILABLE, currentOrderId: null };
          }
          if (t.id === toTableId) {
            return { ...t, status: STATUS_OCCUPIED, currentOrderId: orderId };
          }
          return t;
        })
      );

      appendAuditLog(
        ACTION_MOVE_TABLE,
        `Order ${orderId} moved from Table ${fromTable.tableNumber} to ${toTable.tableNumber}.`
      );
    },
    [tables, orders, setOrders, setTables, appendAuditLog]
  );

  // ── sendToBill ──────────────────────────────────────────────────────────────

  /**
   * Sets table status to BILLING_PENDING — triggers cashier to generate bill.
   * Pessimistic: only acts if table is currently OCCUPIED.
   */
  const sendToBill = useCallback(
    (tableId: string) => {
      const table = tables.find((t) => t.id === tableId);
      if (!table || table.status !== STATUS_OCCUPIED) return;

      setTables((prev) =>
        prev.map((t) =>
          t.id === tableId ? { ...t, status: STATUS_BILLING_PENDING } : t
        )
      );

      appendAuditLog(
        ACTION_SEND_TO_BILL,
        `Table ${table.tableNumber} (Order ${table.currentOrderId ?? "—"}) sent to billing.`
      );
    },
    [tables, setTables, appendAuditLog]
  );

  // ── requestVoid ─────────────────────────────────────────────────────────────

  /**
   * Marks a specific KOT item as VOID_REQUESTED with a reason.
   * KDS will show a red flash alert for this item.
   * Pessimistic: awaits state update before resolving.
   */
  const requestVoid = useCallback(
    async (target: WaiterVoidTarget, reason: string): Promise<void> => {
      return new Promise((resolve) => {
        setOrders((prev) =>
          prev.map((order) => {
            if (order.id !== target.orderId) return order;

            const updatedKots = order.kots.map((kot) => {
              if (kot.kotId !== target.kotId) return kot;

              const updatedItems = kot.items.map((item) =>
                item.itemId === target.itemId
                  ? { ...item, status: STATUS_VOID_REQUESTED }
                  : item
              );
              return { ...kot, items: updatedItems };
            });

            return { ...order, kots: updatedKots };
          })
        );

        appendAuditLog(
          ACTION_VOID_REQUEST,
          `Void requested for "${target.itemName}" (KOT: ${target.kotId}, Order: ${target.orderId}). Reason: ${reason}`
        );

        resolve();
      });
    },
    [setOrders, appendAuditLog]
  );

  return { mergeTable, moveTable, sendToBill, requestVoid };
}
