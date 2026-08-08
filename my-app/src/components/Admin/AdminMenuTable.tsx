"use client";

// RESPONSIBILITY: Renders the menu items data table for the Admin Menu CRUD page.
// Columns: Name | Category | Station | Price | Variants | Available | Actions.
// Row actions: Edit, Delete (with "Type DELETE" confirm dialog), Toggle availability.
// Pure display component — no localStorage access, no calculations.
// DATA FLOW: useAdminMenu → admin/menu/page.tsx → AdminMenuTable → UI

import { useState } from "react";
import { Pencil, Trash2, CheckCircle, XCircle } from "lucide-react";
import { formatCurrency } from "@/lib/formatters";
import type { AppMenuItem } from "@/types/appTypes";
import type { AdminMenuTableProps } from "@/components/Admin/AdminTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const DELETE_CONFIRM_WORD = "DELETE" as const;
const STATION_COLORS = {
  Kitchen: "bg-info-bg text-info",
  Bar:     "bg-pay-upi-bg text-pay-upi",
  Bakery:  "bg-warning-bg text-warning",
} as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Delete confirmation dialog — requires typing "DELETE" to confirm.
interface DeleteDialogProps {
  itemName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteDialog({ itemName, onConfirm, onCancel }: DeleteDialogProps) {
  const [input, setInput] = useState<string>("");
  const isConfirmed = input === DELETE_CONFIRM_WORD;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onCancel}
    >
      <div
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-card border border-border p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-col gap-1">
          <h3 className="text-[15px] font-bold text-text-primary">Delete Menu Item</h3>
          <p className="text-[13px] text-text-secondary">
            This will permanently delete <span className="font-semibold text-text-primary">{itemName}</span>.
            Type <span className="font-mono font-bold text-danger">DELETE</span> to confirm.
          </p>
        </div>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type DELETE"
          className="rounded-lg border border-border bg-input px-3 py-2 text-[13px] text-text-primary placeholder:text-text-disabled focus:border-border-focus focus:outline-none"
        />
        <div className="flex gap-2">
          <button
            onClick={onCancel}
            className="flex-1 rounded-lg border border-border py-2 text-[13px] font-semibold text-text-secondary hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={!isConfirmed}
            className="flex-1 rounded-lg bg-danger py-2 text-[13px] font-semibold text-white disabled:opacity-40"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Menu items data table with edit, delete, and availability toggle actions.
 * Delete requires typing "DELETE" to confirm (Rule 13.2 — sensitive action guard).
 */
export function AdminMenuTable({
  menuItems,
  onEdit,
  onDelete,
  onToggleAvailability,
}: AdminMenuTableProps) {
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);

  function handleDeleteClick(id: string, name: string) {
    setDeleteTarget({ id, name });
  }

  function handleDeleteConfirm() {
    if (!deleteTarget) return;
    onDelete(deleteTarget.id, deleteTarget.name);
    setDeleteTarget(null);
  }

  // ── Empty state ────────────────────────────────────────────────────────────
  if (menuItems.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-16 text-text-secondary">
        <p className="text-sm font-medium">No menu items found</p>
        <p className="text-[12px]">Click &quot;+ Add Item&quot; to create the first item</p>
      </div>
    );
  }

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border bg-primary/5">
              {["Name", "Category", "Station", "Price", "Variants", "Available", "Actions"].map((h) => (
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
            {menuItems.map((item) => {
              const stationStyle = STATION_COLORS[item.station] ?? "bg-card text-text-secondary";
              return (
                <tr
                  key={item.id}
                  className="border-b border-border last:border-0 odd:bg-card even:bg-page hover:bg-primary/5 transition-colors"
                >
                  {/* Name */}
                  <td className="px-4 py-3">
                    <p className="text-[13px] font-medium text-text-primary">{item.name}</p>
                    {item.isSpecial && (
                      <span className="text-[10px] font-semibold text-warning">★ Special</span>
                    )}
                  </td>

                  {/* Category */}
                  <td className="px-4 py-3 text-[12px] text-text-secondary">{item.category}</td>

                  {/* Station */}
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${stationStyle}`}>
                      {item.station}
                    </span>
                  </td>

                  {/* Price */}
                  <td className="px-4 py-3 text-[13px] font-medium text-text-primary">
                    {formatCurrency(item.price)}
                  </td>

                  {/* Variants */}
                  <td className="px-4 py-3 text-[12px] text-text-secondary">
                    {item.variants.length > 0
                      ? item.variants.map((v) => v.name).join(", ")
                      : "—"}
                  </td>

                  {/* Available toggle */}
                  <td className="px-4 py-3">
                    <button
                      onClick={() => onToggleAvailability(item.id)}
                      aria-label={item.isAvailable ? "Mark unavailable" : "Mark available"}
                      className="flex items-center gap-1 text-[12px] font-medium transition-opacity hover:opacity-70"
                    >
                      {item.isAvailable ? (
                        <>
                          <CheckCircle size={15} className="text-success" />
                          <span className="text-success">Yes</span>
                        </>
                      ) : (
                        <>
                          <XCircle size={15} className="text-danger" />
                          <span className="text-danger">No</span>
                        </>
                      )}
                    </button>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onEdit(item)}
                        aria-label={`Edit ${item.name}`}
                        className="rounded-lg p-1.5 text-text-secondary hover:bg-info-bg hover:text-info transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(item.id, item.name)}
                        aria-label={`Delete ${item.name}`}
                        className="rounded-lg p-1.5 text-text-secondary hover:bg-danger-bg hover:text-danger transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Delete confirm dialog */}
      {deleteTarget && (
        <DeleteDialog
          itemName={deleteTarget.name}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </>
  );
}
