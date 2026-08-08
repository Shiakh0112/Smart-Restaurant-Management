"use client";

// RESPONSIBILITY: Final receipt modal shown after successful checkout.
// Displays thermal-style receipt preview with itemized bill + tax breakdown.
// Provides Print (window.print), WhatsApp share (wa.me link), and Close actions.
// @media print hides all UI chrome — only receipt content is printed.
// DATA FLOW: billing/page.tsx → BillingReceiptModal → window.print / wa.me / onClose

import { useEffect } from "react";
import { Printer, MessageCircle, X } from "lucide-react";
import { formatCurrency, formatDateTime } from "@/lib/formatters";
import type { BillingReceiptModalProps } from "@/components/Billing/BillingTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const RESTAURANT_NAME    = "Spice Garden Restaurant" as const;
const RESTAURANT_ADDRESS = "123, MG Road, Bengaluru — 560001" as const;
const RESTAURANT_GSTIN   = "GSTIN: 29ABCDE1234F1Z5" as const;
const RECEIPT_DIVIDER    = "─────────────────────────────────" as const;

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Single tax row — hidden when value is zero.
function TaxRow({ label, value }: { label: string; value: number }) {
  if (value === 0) return null;
  return (
    <div className="flex justify-between text-[11px] text-text-secondary">
      <span>{label}</span>
      <span>{formatCurrency(value)}</span>
    </div>
  );
}

// RESPONSIBILITY: Single cart item row in receipt.
function ReceiptItemRow({ name, qty, totalPrice }: { name: string; qty: number; totalPrice: number }) {
  return (
    <div className="flex justify-between text-[12px]">
      <span className="flex-1 pr-2 text-text-primary">
        {name} <span className="text-text-secondary">×{qty}</span>
      </span>
      <span className="text-text-primary">{formatCurrency(totalPrice)}</span>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * Full-screen modal showing the final receipt after checkout.
 * Escape key closes the modal.
 * window.print() triggers @media print styles — only receipt content visible.
 */
export function BillingReceiptModal({
  isOpen,
  cartItems,
  taxBreakdown,
  tableNumber,
  customerName,
  customerPhone,
  whatsAppLink,
  onClose,
}: BillingReceiptModalProps) {
  // Escape key handler — close modal on Escape
  // Deps: isOpen, onClose — only active when modal is open
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const now = formatDateTime(Date.now());

  function handlePrint() {
    window.print();
  }

  function handleWhatsApp() {
    window.open(whatsAppLink, "_blank", "noopener,noreferrer");
  }

  return (
    <>
      {/*
        @media print styles injected via <style> tag.
        Hides everything except #billing-receipt-content.
        Rule 68: mobile-first — 80mm thermal width on print.
      */}
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #billing-receipt-content,
          #billing-receipt-content * { visibility: visible !important; }
          #billing-receipt-content {
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            width: 80mm !important;
            padding: 4mm !important;
            font-size: 11px !important;
            font-family: monospace !important;
          }
        }
      `}</style>

      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        onClick={onClose}
      >
        {/* Modal card — stop propagation so inner clicks don't close */}
        <div
          className="relative flex w-full max-w-sm flex-col gap-0 rounded-2xl bg-card border border-border shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header — hidden on print */}
          <div className="flex items-center justify-between border-b border-border px-5 py-4 print:hidden">
            <h2 className="text-[15px] font-bold text-text-primary">Receipt</h2>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover"
              aria-label="Close receipt"
            >
              <X size={18} />
            </button>
          </div>

          {/* ── Receipt Content (printed) ─────────────────────────────────── */}
          <div
            id="billing-receipt-content"
            className="flex flex-col gap-1 px-5 py-4 font-mono"
          >
            {/* Restaurant header */}
            <div className="flex flex-col items-center gap-0.5 text-center">
              <p className="text-[13px] font-bold text-text-primary">{RESTAURANT_NAME}</p>
              <p className="text-[10px] text-text-secondary">{RESTAURANT_ADDRESS}</p>
              <p className="text-[10px] text-text-secondary">{RESTAURANT_GSTIN}</p>
            </div>

            <p className="my-1 text-center text-[10px] text-text-secondary">{RECEIPT_DIVIDER}</p>

            {/* Table + date */}
            <div className="flex justify-between text-[11px] text-text-secondary">
              <span>Table: {tableNumber}</span>
              <span>{now}</span>
            </div>

            {/* Customer info — only shown if present */}
            {customerName && (
              <p className="text-[11px] text-text-secondary">
                Customer: {customerName}
                {customerPhone ? ` (${customerPhone})` : ""}
              </p>
            )}

            <p className="my-1 text-center text-[10px] text-text-secondary">{RECEIPT_DIVIDER}</p>

            {/* Itemized list */}
            <div className="flex flex-col gap-1">
              {cartItems.map((item) => (
                <ReceiptItemRow
                  key={`${item.itemId}-${item.notes}`}
                  name={item.name}
                  qty={item.qty}
                  totalPrice={item.totalPrice}
                />
              ))}
            </div>

            <p className="my-1 text-center text-[10px] text-text-secondary">{RECEIPT_DIVIDER}</p>

            {/* Tax breakdown */}
            <div className="flex flex-col gap-0.5">
              <TaxRow label="Subtotal"       value={taxBreakdown.subtotal} />
              <TaxRow label="CGST (2.5%)"    value={taxBreakdown.cgst} />
              <TaxRow label="SGST (2.5%)"    value={taxBreakdown.sgst} />
              <TaxRow label="Service (5%)"   value={taxBreakdown.serviceCharge} />
              <TaxRow label="Liquor VAT"     value={taxBreakdown.vat} />
              {taxBreakdown.discount > 0 && (
                <div className="flex justify-between text-[11px] text-success">
                  <span>Discount</span>
                  <span>-{formatCurrency(taxBreakdown.discount)}</span>
                </div>
              )}
              {taxBreakdown.loyaltyRedeemed > 0 && (
                <div className="flex justify-between text-[11px] text-success">
                  <span>Loyalty Redeemed</span>
                  <span>-{formatCurrency(taxBreakdown.loyaltyRedeemed)}</span>
                </div>
              )}
              <TaxRow label="Round Off"      value={taxBreakdown.roundOff} />
            </div>

            <p className="my-1 text-center text-[10px] text-text-secondary">{RECEIPT_DIVIDER}</p>

            {/* Grand total */}
            <div className="flex justify-between">
              <span className="text-[15px] font-bold text-text-primary">TOTAL</span>
              <span className="text-[15px] font-bold text-text-primary">
                {formatCurrency(taxBreakdown.totalAmount)}
              </span>
            </div>

            <p className="my-1 text-center text-[10px] text-text-secondary">{RECEIPT_DIVIDER}</p>

            <p className="text-center text-[11px] text-text-secondary">
              Thank you for dining with us! 🙏
            </p>
          </div>

          {/* Action buttons — hidden on print */}
          <div className="flex gap-2 border-t border-border px-5 py-4 print:hidden">
            <button
              onClick={handlePrint}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-surface-hover py-2.5 text-[13px] font-semibold text-text-primary hover:opacity-80"
            >
              <Printer size={15} />
              Print
            </button>

            {customerPhone && (
              <button
                onClick={handleWhatsApp}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-success/10 py-2.5 text-[13px] font-semibold text-success hover:opacity-80"
              >
                <MessageCircle size={15} />
                WhatsApp
              </button>
            )}

            <button
              onClick={onClose}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-[13px] font-semibold text-white hover:opacity-80"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
