// RESPONSIBILITY: Single source of truth for all AppShell navigation data.
// Hardcoded now — tomorrow replace with API call in this file only, zero UI changes.
// DATA FLOW: AppShellConstants.ts → AppShellSidebar → AppShellSidebarNavItem

import type { AppShellNavGroup } from "@/components/AppShell/AppShellTypes";

// Structure.txt Rule 35: No magic strings — nav hrefs as constants
export const APP_ROUTES = {
  DASHBOARD:       "/dashboard",
  REPORTS:         "/reports",
  WAITER:          "/waiter",
  KITCHEN:         "/kitchen",
  BILLING:         "/billing",
  CUSTOMER_QR:     "/customer",
  FLOOR_MAP:       "/floor-map",
  TABLE_MATRIX:    "/table-matrix",
  RESERVATIONS:    "/reservations",
  MENU:            "/admin/menu",
  RECIPE:          "/recipe",
  INVENTORY:       "/admin/inventory",
  WASTE:           "/waste",
  COMBOS:          "/combos",
  COLLECT_BILLING: "/collect-billing",
  PAYMENT_HISTORY: "/payment-history",
  LOYALTY:         "/loyalty",
  TAX:             "/tax",
  BRANCH_SETTINGS: "/branch-settings",
  STAFF:           "/staff",
  AUDIT_LOGS:      "/admin/audit",
  SHIFT:           "/admin/shift",
  BACKUP:          "/admin/data",
  ADMIN_QR:        "/admin/qr",
  SETTINGS:        "/settings",
} as const;

export const APP_SHELL_NAV_GROUPS: AppShellNavGroup[] = [
  {
    groupLabel: null,
    items: [
      { id: "dashboard", label: "Dashboard", href: APP_ROUTES.DASHBOARD, iconName: "LayoutDashboard" },
      { id: "reports", label: "Reports", href: APP_ROUTES.REPORTS, iconName: "BarChart2" },
    ],
  },
  {
    groupLabel: "Operations",
    items: [
      { id: "waiter", label: "Waiter / Floor Captain", href: APP_ROUTES.WAITER, iconName: "Bell" },
      { id: "kitchen", label: "Kitchen KDS Terminal", href: APP_ROUTES.KITCHEN, iconName: "ChefHat" },
      { id: "billing", label: "Cashier Billing POS", href: APP_ROUTES.BILLING, iconName: "CreditCard" },
      { id: "customer-qr", label: "Customer QR View", href: APP_ROUTES.CUSTOMER_QR, iconName: "QrCode" },
    ],
  },
  {
    groupLabel: "Tables & Reservations",
    items: [
      { id: "floor-map", label: "Floor Map", href: APP_ROUTES.FLOOR_MAP, iconName: "Map" },
      { id: "table-matrix", label: "Table Matrix", href: APP_ROUTES.TABLE_MATRIX, iconName: "Grid3x3" },
      { id: "reservations", label: "Advance Reservations", href: APP_ROUTES.RESERVATIONS, iconName: "CalendarDays" },
    ],
  },
  {
    groupLabel: "Inventory & Menu",
    items: [
      { id: "menu", label: "Menu & Item Master", href: APP_ROUTES.MENU, iconName: "UtensilsCrossed" },
      { id: "recipe", label: "Recipe Ingredients", href: APP_ROUTES.RECIPE, iconName: "FlaskConical" },
      { id: "inventory", label: "Stock Inventory", href: APP_ROUTES.INVENTORY, iconName: "Package" },
      { id: "waste", label: "Waste Management", href: APP_ROUTES.WASTE, iconName: "Trash2" },
      { id: "combos", label: "Combos & Happy Hours", href: APP_ROUTES.COMBOS, iconName: "Zap" },
    ],
  },
  {
    groupLabel: "Finance & CRM",
    items: [
      { id: "collect-billing", label: "Collect Billing", href: APP_ROUTES.COLLECT_BILLING, iconName: "Banknote" },
      { id: "payment-history", label: "Payment History", href: APP_ROUTES.PAYMENT_HISTORY, iconName: "Receipt" },
      { id: "loyalty", label: "Loyalty & CRM Customers", href: APP_ROUTES.LOYALTY, iconName: "Gift" },
      { id: "tax", label: "Tax & Service Charges", href: APP_ROUTES.TAX, iconName: "Percent" },
    ],
  },
  {
    groupLabel: "Admin & System",
    items: [
      { id: "branch-settings", label: "Branch Settings", href: APP_ROUTES.BRANCH_SETTINGS, iconName: "Building2" },
      { id: "staff", label: "Staff & Roles", href: APP_ROUTES.STAFF, iconName: "Users" },
      { id: "audit-logs", label: "Permissions & Audit Logs", href: APP_ROUTES.AUDIT_LOGS, iconName: "ShieldCheck" },
      { id: "shift", label: "Shift & Day-Close", href: APP_ROUTES.SHIFT, iconName: "Timer" },
      { id: "backup", label: "Data Backup & Restore", href: APP_ROUTES.BACKUP, iconName: "HardDrive" },
      { id: "admin-qr", label: "Table QR Generator", href: APP_ROUTES.ADMIN_QR, iconName: "QrCode" },
      { id: "settings", label: "Settings", href: APP_ROUTES.SETTINGS, iconName: "Settings" },
    ],
  },
];

// Branch name — hardcoded now, replace with API/context later
export const APP_SHELL_DEFAULT_BRANCH = "Main Branch";
