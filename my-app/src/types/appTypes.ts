// RESPONSIBILITY: Single source of truth for ALL TypeScript interfaces and
// union types used across the entire app — Waiter, Kitchen, Billing, Admin, CRM.
// No logic, no imports, no component code — pure type definitions only.
// DATA FLOW: appTypes.ts → imported by hooks, components, utils across all modules

// ─── Union Types (Rule 35: No inline string literals anywhere in the app) ─────

export type TableSection = "Dining" | "AC" | "Outdoor";

export type TableStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "BILLING_PENDING"
  | "RESERVED";

export type KitchenStation = "Kitchen" | "Bar" | "Bakery";

export type KotItemStatus =
  | "PENDING"
  | "COOKING"
  | "READY"
  | "VOID_REQUESTED"
  | "VOIDED";

export type OrderStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export type PaymentMethod = "CASH" | "UPI" | "CARD" | "SPLIT";

export type StockUnit = "kg" | "g" | "L" | "pcs";

export type ShiftStatus = "OPEN" | "CLOSED";

export type ReservationStatus = "CONFIRMED" | "CANCELLED";

export type UserRole = "ADMIN" | "WAITER" | "CASHIER" | "KITCHEN";

// ─── 1. Tables ────────────────────────────────────────────────────────────────

export interface AppTable {
  id: string;
  tableNumber: string;
  section: TableSection;
  status: TableStatus;
  currentOrderId: string | null;
  mergedTables: string[];
}

// ─── 2. Menu ──────────────────────────────────────────────────────────────────

export interface AppMenuVariant {
  name: string;
  price: number;
}

export interface AppMenuRecipeItem {
  ingredientId: string;
  qty: number;
}

export interface AppMenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  station: KitchenStation;
  isAvailable: boolean;
  variants: AppMenuVariant[];
  recipe: AppMenuRecipeItem[];
  isSpecial: boolean;
  specialExpiry?: number; // Unix timestamp ms
}

// ─── 3. Combos ────────────────────────────────────────────────────────────────

export interface AppCombo {
  id: string;
  name: string;
  requiredItemIds: string[];
  comboPrice: number;
  happyHourStart: string | null; // "HH:MM" format
  happyHourEnd: string | null;   // "HH:MM" format
}

// ─── 4. Inventory ─────────────────────────────────────────────────────────────

export interface AppInventoryItem {
  id: string;
  name: string;
  currentStock: number;
  unit: StockUnit;
  threshold: number;
  expiryDate: string; // "YYYY-MM-DD"
}

// ─── 5. Orders & KOTs ────────────────────────────────────────────────────────

export interface AppKotItem {
  itemId: string;
  qty: number;
  notes?: string;
  status: KotItemStatus;
}

export interface AppKot {
  kotId: string;
  station: KitchenStation;
  items: AppKotItem[];
  timestamp: number; // Unix ms
}

export interface AppCustomerInfo {
  name: string;
  phone: string;
}

export interface AppOrder {
  id: string;
  tableNumber: string;
  kots: AppKot[];
  prepTimeMins: number;
  status: OrderStatus;
  customerInfo: AppCustomerInfo | null;
}

// ─── 6. Sales History ────────────────────────────────────────────────────────

export interface AppSplitDetails {
  cash: number;
  upi: number;
  card: number;
}

export interface AppSalesRecord {
  id: string;
  orderId: string;
  tableNumber: string;
  subtotal: number;
  cgst: number;
  sgst: number;
  serviceCharge: number;
  vat: number;
  discount: number;
  loyaltyRedeemed: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  splitDetails: AppSplitDetails | null;
  cashierId: string;
  timestamp: number; // Unix ms
}

// ─── 7. CRM Customers ────────────────────────────────────────────────────────

export interface AppCrmCustomer {
  phone: string;
  name: string;
  loyaltyPoints: number;
  totalVisits: number;
  history: string[]; // sale IDs
}

// ─── 8. Reservations ─────────────────────────────────────────────────────────

export interface AppReservation {
  id: string;
  tableId: string;
  customerName: string;
  phone: string;
  guestCount: number;
  slotTime: string; // ISO 8601
  status: ReservationStatus;
}

// ─── 9. Shift Register ───────────────────────────────────────────────────────

export interface AppWaiterStat {
  ordersServed: number;
  totalSales: number;
}

export interface AppShiftRegister {
  id: string;
  openingCash: number;
  closingCash: number | null;
  expectedCash: number | null;
  variance: number | null;
  totalSales: number;
  shiftStatus: ShiftStatus;
  openedAt: number;   // Unix ms
  closedAt: number | null;
  waiterStats: Record<string, AppWaiterStat>;
}

// ─── 10. Audit Logs ──────────────────────────────────────────────────────────

export interface AppAuditLog {
  id: string;
  action: string;
  details: string;
  userRole: UserRole;
  timestamp: number; // Unix ms
}

// ─── 11. Wastage ─────────────────────────────────────────────────────────────

export interface AppWastage {
  id: string;
  ingredientId: string;
  qty: number;
  unit: StockUnit;
  reason: string;
  timestamp: number; // Unix ms
}

// ─── 12. Feedbacks ───────────────────────────────────────────────────────────

export interface AppFeedback {
  id: string;
  orderId: string;
  tableNumber: string;
  rating: number; // 1–5
  comment: string;
  timestamp: number; // Unix ms
}
