"use client";

// RESPONSIBILITY: Inventory data table with inline stock editing, status badges,
// and expiry date color coding. Click-to-edit pattern (Pattern 5k) for currentStock.
// Pure display component — no localStorage access.
// DATA FLOW: useAdminInventory → admin/inventory/page.tsx → AdminInventoryTable → UI

import { useState } from "react";
import { Check, Pencil } from "lucide-react";
import type { AppInventoryItem } from "@/types/appTypes";
import type { AdminInventoryTableProps } from "@/components/Admin/AdminTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const MS_PER_DAY          = 86_400_000 as const;
const EXPIRY_DANGER_DAYS  = 0          as const; // already expired
const EXPIRY_WARNING_DAYS = 3          as const;

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

type StockStatus = "OK" | "LOW" | "EXPIRED";

function getStockStatus(item: AppInventoryItem): StockStatus {
  const today = new Date().toISOString().slice(0, 10);
  if (item.expiryDate < today) return "EXPIRED";
  if (item.currentStock < item.threshold) return "LOW";
  return "OK";
}

function getExpiryClass(expiryDate: string): string {
  const today      = new Date().toISOString().slice(0, 10);
  const cutoff     = new Date(Date.now() + EXPIRY_WARNING_DAYS * MS_PER_DAY)
    .toISOString()
    .slice(0, 10);

  if (expiryDate < today)   return "text-danger font-semibold";
  if (expiryDate <= cutoff) return "text-warning font-semibold";
  return "text-text-secondary";
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Status badge for a single inventory row.
function StatusBadge({ status }: { status: StockStatus }) {
  const styles: Record<StockStatus, string> = {
    OK:      "bg-success-bg text-success",
    LOW:     "bg-warning-bg text-warning",
    EXPIRED: "bg-danger-bg text-danger",
  };
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles[status]}`}>
      {status === "OK" ? "OK" : status === "LOW" ? "Low Stock" : "Expired"}
    </span>
  );
}

// RESPONSIBILITY: Inline editable stock qty cell — click pencil to edit, check to save.
interface EditableCellProps {
  itemId:        string;
  currentStock:  number;
  unit:          string;
  onSave:        (id: string, qty: number) => void;
}

function EditableStockCell({ itemId, currentStock, unit, onSave }: EditableCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft,   setDraft]   = useState<string>(String(currentStock));

  function handleSave() {
    const parsed = parseFloat(draft);
    if (!isNaN(parsed) && parsed >= 0) onSave(itemId, parsed);
    setEditing(false);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") handleSave();
    if (e.key === "Escape") setEditing(false);
  }

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <input
          autoFocus
          type="number"
          min={0}
          step={0.1}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          className="w-20 rounded-lg border border-border-focus bg-input px-2 py-1 text-[12px] text-text-primary focus:outline-none"
        />
        <span className="text-[11px] text-text-secondary">{unit}</span>
        <button
          onClick={handleSave}
          className="rounded-lg p-1 text-success hover:bg-success-bg transition-colors"
          aria-label="Save stock"
        >
          <Check size={13} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[13px] font-medium text-text-primary">
        {currentStock} {unit}
      </span>
      <button
        onClick={() => { setDraft(String(currentStock)); setEditing(true); }}
        className="rounded p-0.5 text-text-disabled hover:text-text-secondary transition-colors"
        aria-label="Edit stock"
      >
        <Pencil size={11} />
      </button>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Inventory data table with inline stock editing and status/expiry color coding.
 * Click pencil icon on any stock cell to edit inline.
 */
export function AdminInventoryTable({ inventoryItems, onUpdateStock }: AdminInventoryTableProps) {
  if (inventoryItems.length === 0) {
    return (
      <div className="flex items-center justify-center py-16 text-text-secondary">
        <p className="text-sm">No inventory items found</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-border bg-primary/5">
            {["Ingredient", "Current Stock", "Threshold", "Expiry Date", "Status"].map((h) => (
              <th
                key={h}
                className="px-4 py-3 text-[11px] font-semibold uppercase tracking-wide text-text-secondary"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {inventoryItems.map((item) => {
            const status      = getStockStatus(item);
            const expiryClass = getExpiryClass(item.expiryDate);
            return (
              <tr
                key={item.id}
                className="border-b border-border last:border-0 odd:bg-card even:bg-page hover:bg-primary/5 transition-colors"
              >
                <td className="px-4 py-3 text-[13px] font-medium text-text-primary">
                  {item.name}
                </td>
                <td className="px-4 py-3">
                  <EditableStockCell
                    itemId={item.id}
                    currentStock={item.currentStock}
                    unit={item.unit}
                    onSave={onUpdateStock}
                  />
                </td>
                <td className="px-4 py-3 text-[12px] text-text-secondary">
                  {item.threshold} {item.unit}
                </td>
                <td className={`px-4 py-3 text-[12px] ${expiryClass}`}>
                  {item.expiryDate}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={status} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
