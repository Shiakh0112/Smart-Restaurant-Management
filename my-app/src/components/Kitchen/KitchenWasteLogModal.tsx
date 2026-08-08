"use client";

// RESPONSIBILITY: Modal form to log spoiled/damaged ingredients for waste tracking.
// Uses React Hook Form + Zod for validation. Ingredient dropdown from inventoryItems.
// Unit auto-displays (read-only) based on selected ingredient.
// Pessimistic UI — confirm button disabled while submitting.
// DATA FLOW: KitchenWasteLogModal → useKitchenStock.logWaste → app_wastage + app_audit_logs

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X, Loader2 } from "lucide-react";
import { useKitchenStock } from "@/hooks/useKitchenStock";
import type { KitchenWasteLogModalProps, WasteLogFormValues } from "@/components/Kitchen/KitchenTypes";

// ─── Zod Schema (Rule 16: RHF + Zod for forms with 2+ inputs) ────────────────

const WasteLogSchema = z.object({
  ingredientId: z.string().min(1, "Select an ingredient"),
  qty:          z.number().min(0.1, "Qty must be greater than 0"),
  reason:       z.string().min(5, "Reason must be at least 5 characters"),
});

// WasteLogFormValues imported from KitchenTypes — must match schema output

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Waste log modal — z-40 overlay.
 * Submits waste entry via useKitchenStock.logWaste().
 * Resets form on every open. Closes on Escape or backdrop click.
 */
export function KitchenWasteLogModal({ isOpen, onClose }: KitchenWasteLogModalProps) {
  const { inventoryItems, logWaste } = useKitchenStock();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isValid },
  } = useForm<WasteLogFormValues>({
    resolver: zodResolver(WasteLogSchema),
    mode: "onChange",
    defaultValues: { ingredientId: "", qty: 0, reason: "" },
  });

  // Reset form every time modal opens — Rule 55: dep = isOpen
  // Deps: isOpen — reset only when modal opens/closes
  useEffect(() => {
    if (isOpen) reset({ ingredientId: "", qty: 0, reason: "" });
  }, [isOpen, reset]);

  // Escape key closes modal — Rule 55: dep = isOpen + onClose
  // Deps: isOpen, onClose — listener only active when modal is open
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Derive selected ingredient's unit for read-only display
  const selectedIngredientId = watch("ingredientId");
  const selectedIngredient   = inventoryItems.find((i) => i.id === selectedIngredientId);
  const selectedUnit         = selectedIngredient?.unit ?? "—";

  async function handleFormSubmit(values: WasteLogFormValues) {
    logWaste(values.ingredientId, values.qty, values.reason);
    onClose();
  }

  if (!isOpen) return null;

  return (
    // Backdrop — z-40, click closes
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Log waste entry"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      {/* Modal card — stop propagation so inner clicks don't close */}
      <div
        className="w-full max-w-md rounded-xl border border-border bg-card p-7 shadow-2xl shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Header ── */}
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-bold text-text-primary">Log Waste</h2>
            <p className="mt-0.5 text-[12px] text-text-secondary">
              Record spoiled or damaged ingredients
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close waste log modal"
            className="rounded-md p-1 text-text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} />
          </button>
        </div>

        {/* ── Form ── */}
        <form onSubmit={handleSubmit(handleFormSubmit)} noValidate className="flex flex-col gap-5">

          {/* Ingredient select */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ingredientId" className="text-[12px] font-semibold text-text-secondary uppercase tracking-wide">
              Ingredient <span className="text-danger">*</span>
            </label>
            <select
              id="ingredientId"
              {...register("ingredientId")}
              className={[
                "w-full rounded-md border bg-input px-3 py-2",
                "text-[14px] text-text-primary",
                "focus:outline-none focus:border-border-focus",
                errors.ingredientId ? "border-danger" : "border-border",
              ].join(" ")}
            >
              <option value="">— Select ingredient —</option>
              {inventoryItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} ({item.unit})
                </option>
              ))}
            </select>
            {errors.ingredientId && (
              <p className="text-[12px] text-danger">{errors.ingredientId.message}</p>
            )}
          </div>

          {/* Qty + Unit row */}
          <div className="flex gap-3">
            <div className="flex flex-1 flex-col gap-1.5">
              <label htmlFor="qty" className="text-[12px] font-semibold text-text-secondary uppercase tracking-wide">
                Quantity <span className="text-danger">*</span>
              </label>
              <input
                id="qty"
                type="number"
                step="0.1"
                min="0.1"
                {...register("qty", { valueAsNumber: true })}
                placeholder="0"
                className={[
                  "w-full rounded-md border bg-input px-3 py-2",
                  "text-[14px] text-text-primary",
                  "focus:outline-none focus:border-border-focus",
                  "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none",
                  errors.qty ? "border-danger" : "border-border",
                ].join(" ")}
              />
              {errors.qty && (
                <p className="text-[12px] text-danger">{errors.qty.message}</p>
              )}
            </div>

            {/* Unit — read-only, auto-filled */}
            <div className="flex w-20 flex-col gap-1.5">
              <label className="text-[12px] font-semibold text-text-secondary uppercase tracking-wide">
                Unit
              </label>
              <div className="flex h-[38px] items-center rounded-md border border-border bg-input px-3 text-[14px] text-text-secondary">
                {selectedUnit}
              </div>
            </div>
          </div>

          {/* Reason */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reason" className="text-[12px] font-semibold text-text-secondary uppercase tracking-wide">
              Reason <span className="text-danger">*</span>
            </label>
            <textarea
              id="reason"
              rows={3}
              {...register("reason")}
              placeholder="e.g. Expired, dropped, spoiled overnight..."
              className={[
                "w-full resize-none rounded-md border bg-input px-3 py-2",
                "text-[14px] text-text-primary placeholder:text-text-disabled",
                "focus:outline-none focus:border-border-focus",
                errors.reason ? "border-danger" : "border-border",
              ].join(" ")}
            />
            {errors.reason && (
              <p className="text-[12px] text-danger">{errors.reason.message}</p>
            )}
          </div>

          {/* Footer buttons */}
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-border px-4 py-2 text-[14px] font-medium text-text-primary transition-colors hover:border-text-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isValid || isSubmitting}
              className={[
                "flex min-w-[110px] items-center justify-center gap-2 rounded-md px-4 py-2",
                "text-[14px] font-medium text-white transition-colors",
                !isValid || isSubmitting
                  ? "cursor-not-allowed bg-primary opacity-50"
                  : "bg-primary hover:bg-primary-hover",
              ].join(" ")}
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  Saving…
                </>
              ) : (
                "Log Waste"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
