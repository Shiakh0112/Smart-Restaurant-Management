// RESPONSIBILITY: All TypeScript types for the Kitchen KDS module.
// No logic, no imports from other modules — pure type definitions only.
// DATA FLOW: KitchenTypes.ts → imported by KitchenKotCard, KitchenKotGrid,
//            KitchenStatusPipeline, KitchenPrepTimeInput, useKitchenKds, kitchen/page.tsx

import type { AppKotItem, AppMenuItem, AppInventoryItem, KitchenStation } from "@/types/appTypes";

// ─── Station Tab Type (Rule 35: No magic strings) ─────────────────────────────

export type KitchenStationTab = "All" | KitchenStation;

// ─── Pipeline Step (maps KotItemStatus → 3-step UI pipeline) ─────────────────

export type KitchenPipelineStep = "PENDING" | "COOKING" | "READY";

// ─── Flattened KOT (orderId + tableNumber merged with KOT data) ───────────────

export interface KitchenFlatKot {
  kotId: string;
  orderId: string;
  tableNumber: string;
  station: KitchenStation;
  items: AppKotItem[];
  timestamp: number; // Unix ms — used for oldest-first sort
  prepTimeMins: number; // from parent order
}

// ─── Component Props ──────────────────────────────────────────────────────────

export interface KitchenKotCardProps {
  kot: KitchenFlatKot;
  onStatusChange: (kotId: string, itemId: string, status: AppKotItem["status"]) => void;
  onPrepTimeSet: (orderId: string, mins: number) => void;
  savingKey: string; // "kotId-itemId" — which item is currently saving
}

export interface KitchenKotGridProps {
  kots: KitchenFlatKot[];
  onStatusChange: KitchenKotCardProps["onStatusChange"];
  onPrepTimeSet: KitchenKotCardProps["onPrepTimeSet"];
  savingKey: string;
}

export interface KitchenStatusPipelineProps {
  currentStatus: AppKotItem["status"];
  onStatusChange: (status: KitchenPipelineStep) => void;
  isDisabled: boolean;
}

export interface KitchenPrepTimeInputProps {
  currentMins: number;
  onSet: (mins: number) => void;
}

// ─── Stock Toggle Props ──────────────────────────────────────────────────────

export interface KitchenStockToggleProps {
  onOpenWasteLog: () => void;
}

// ─── Waste Log Modal Props ────────────────────────────────────────────────────

export interface KitchenWasteLogModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// ─── Waste Log Form Values (Rule 7: types isolated) ──────────────────────────

export interface WasteLogFormValues {
  ingredientId: string;
  qty: number;
  reason: string;
}

// ─── useKitchenStock Return Shape ─────────────────────────────────────────────

export interface UseKitchenStockReturn {
  menuItems: AppMenuItem[];
  inventoryItems: AppInventoryItem[];
  togglingId: string;
  toggleItemAvailability: (itemId: string) => void;
  logWaste: (ingredientId: string, qty: number, reason: string) => void;
}

// ─── Hook Return Shape ────────────────────────────────────────────────────────

export interface UseKitchenKdsReturn {
  allFlatKots: KitchenFlatKot[];
  filteredKots: KitchenFlatKot[];
  menuItemName: (itemId: string) => string;
  savingKey: string;
  updateKotItemStatus: (
    orderId: string,
    kotId: string,
    itemId: string,
    newStatus: AppKotItem["status"]
  ) => void;
  setPrepTime: (orderId: string, mins: number) => void;
  menuItems: AppMenuItem[];
}
