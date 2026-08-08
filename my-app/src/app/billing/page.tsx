"use client";

// RESPONSIBILITY: Cashier Billing POS page shell.
// Two-panel layout: left = BillingTableSelector, right = BillingOrderSummary + panels.
// Feature 17 panels (Discount, CRM, Payment, UPI QR) wired here.
// Manages all state via useBillingOrder + useBillingCrm hooks.
// DATA FLOW: useBillingOrder → billingTables + cartItems + taxBreakdown
//            → BillingTableSelector + BillingOrderSummary + BillingDiscountPanel
//            + BillingCrmPanel + BillingSplitPaymentPanel + BillingUpiQrModal → UI

import { useState, useEffect, useCallback } from "react";
import { useBillingOrder } from "@/hooks/useBillingOrder";
import { useBillingCheckout } from "@/hooks/useBillingCheckout";
import { BillingTableSelector } from "@/components/Billing/BillingTableSelector";
import { BillingOrderSummary } from "@/components/Billing/BillingOrderSummary";
import { BillingDiscountPanel } from "@/components/Billing/BillingDiscountPanel";
import { BillingCrmPanel } from "@/components/Billing/BillingCrmPanel";
import { BillingSplitPaymentPanel } from "@/components/Billing/BillingSplitPaymentPanel";
import { BillingUpiQrModal } from "@/components/Billing/BillingUpiQrModal";
import { BillingReceiptModal } from "@/components/Billing/BillingReceiptModal";
import type {
  BillingPaymentMode,
  BillingSingleMethod,
  BillingSplitPaymentValues,
} from "@/components/Billing/BillingTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Cashier Billing POS" as const;
const PAGE_SUBTITLE = "Select a table to view and process the bill" as const;
const SKELETON_ROWS = 3 as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function BillingPage() {
  // Hydration guard — prevents SSR/client mismatch
  const [isMounted, setIsMounted] = useState(false);

  // Deps: [] — run once on mount only
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rule 6: All data + calculation logic in hook — page is pure shell
  const {
    billingTables,
    selectedTableId,
    cartItems,
    taxBreakdown,
    includeServiceCharge,
    appliedDiscount,
    selectTable,
    toggleServiceCharge,
    applyDiscount,
    clearDiscount,
    setLoyaltyRedeemed,
  } = useBillingOrder();

  // Checkout hook — processCheckout + receipt helpers
  const { isProcessing, processCheckout, buildWhatsAppLink, buildReceiptText } = useBillingCheckout();

  // Payment state — managed at page level, passed to panels
  const [paymentMode,   setPaymentMode]   = useState<BillingPaymentMode>("SINGLE");
  const [singleMethod,  setSingleMethod]  = useState<BillingSingleMethod>("CASH");
  const [splitValues,   setSplitValues]   = useState<BillingSplitPaymentValues>({ cash: 0, upi: 0, card: 0 });
  const [isUpiQrOpen,   setIsUpiQrOpen]   = useState<boolean>(false);

  // Receipt modal state
  const [isReceiptOpen,  setIsReceiptOpen]  = useState<boolean>(false);
  const [receiptWaLink,  setReceiptWaLink]  = useState<string>("");

  // CRM customer state — tracked via BillingCrmPanel's onCustomerChange callback
  const [crmCustomerPhone, setCrmCustomerPhone] = useState<string>("");
  const [crmCustomerName,  setCrmCustomerName]  = useState<string>("");
  const [crmRedeemAmount,  setCrmRedeemAmount]  = useState<number>(0);

  // Selected table info for UPI QR modal + checkout
  const selectedTableInfo   = billingTables.find((bt) => bt.table.id === selectedTableId);
  const selectedTableNumber = selectedTableInfo?.table.tableNumber ?? "";
  const selectedOrderId     = selectedTableInfo?.order.id ?? "";

  // Stable callback — passed to BillingSplitPaymentPanel
  // Deps: none — setter functions are stable
  const handlePaymentReady = useCallback(
    (mode: BillingPaymentMode, method: BillingSingleMethod, split: BillingSplitPaymentValues) => {
      setPaymentMode(mode);
      setSingleMethod(method);
      setSplitValues(split);
    },
    []
  );

  /**
   * Runs processCheckout then opens receipt modal on success.
   * Shared by both direct checkout and post-UPI-confirm flow.
   */
  const handleCheckout = useCallback(async () => {
    const success = await processCheckout({
      orderId:       selectedOrderId,
      tableNumber:   selectedTableNumber,
      taxBreakdown,
      cartItems,
      paymentMode,
      singleMethod,
      splitValues,
      customerPhone: crmCustomerPhone,
      loyaltyEarned: Math.floor(taxBreakdown.totalAmount * 0.05),
      redeemAmount:  crmRedeemAmount,
    });

    if (!success) return;

    const receiptText = buildReceiptText(cartItems, taxBreakdown, selectedTableNumber);
    const waLink      = crmCustomerPhone
      ? buildWhatsAppLink(crmCustomerPhone, receiptText)
      : "";

    setReceiptWaLink(waLink);
    setIsReceiptOpen(true);
  }, [
    processCheckout, selectedOrderId, selectedTableNumber, taxBreakdown,
    cartItems, paymentMode, singleMethod, splitValues,
    crmCustomerPhone, crmRedeemAmount,
    buildReceiptText, buildWhatsAppLink,
  ]);

  function handleProceedToPayment() {
    if (!selectedOrderId || !selectedTableNumber) return;
    if (singleMethod === "UPI" && paymentMode === "SINGLE") {
      setIsUpiQrOpen(true);
      return;
    }
    void handleCheckout();
  }

  function handleUpiConfirm() {
    setIsUpiQrOpen(false);
    void handleCheckout();
  }

  function handleReceiptClose() {
    setIsReceiptOpen(false);
    setReceiptWaLink("");
    setCrmCustomerPhone("");
    setCrmCustomerName("");
    setCrmRedeemAmount(0);
    // Reset table selection — billing page returns to table selector
    selectTable("");
  }

  // ── Skeleton ──────────────────────────────────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <BillingPageHeader />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">
          <div className="flex flex-col gap-2">
            {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <div key={i} className="skeleton h-20 rounded-lg" />
            ))}
          </div>
          <div className="skeleton h-96 rounded-lg" />
        </div>
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      <BillingPageHeader />

      {/* Two-panel layout: left selector + right summary */}
      {/* Mobile: stacked. lg+: side-by-side */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_1fr]">

        {/* Left panel — table selector */}
        <div className="flex flex-col gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
            Pending Tables ({billingTables.length})
          </p>
          <BillingTableSelector
            tables={billingTables}
            selectedTableId={selectedTableId}
            onSelect={selectTable}
          />
        </div>

        {/* Right panel — order summary + discount + CRM + payment */}
        <div className="flex flex-col gap-4">
          {selectedTableId && (
            <p className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
              Bill Summary
            </p>
          )}
          <BillingOrderSummary
            cartItems={cartItems}
            taxBreakdown={taxBreakdown}
            includeServiceCharge={includeServiceCharge}
            onToggleServiceCharge={toggleServiceCharge}
            onProceedToPayment={isProcessing ? () => undefined : handleProceedToPayment}
          />

          {/* Feature 17 panels — only shown when a table is selected */}
          {selectedTableId && cartItems.length > 0 && (
            <>
              <BillingDiscountPanel
                appliedDiscount={appliedDiscount}
                onApply={applyDiscount}
                onClear={clearDiscount}
              />
              <BillingCrmPanel
                totalAmount={taxBreakdown.totalAmount}
                onRedeemChange={(amount) => {
                  setLoyaltyRedeemed(amount);
                  setCrmRedeemAmount(amount);
                }}
                onCustomerChange={(phone, name) => {
                  setCrmCustomerPhone(phone);
                  setCrmCustomerName(name);
                }}
              />
              <BillingSplitPaymentPanel
                totalAmount={taxBreakdown.totalAmount}
                onPaymentReady={handlePaymentReady}
              />
            </>
          )}
        </div>
      </div>

      {/* UPI QR Modal — z-40 */}
      <BillingUpiQrModal
        isOpen={isUpiQrOpen}
        amount={taxBreakdown.totalAmount}
        tableNumber={selectedTableNumber}
        onConfirm={handleUpiConfirm}
        onClose={() => setIsUpiQrOpen(false)}
      />

      {/* Receipt Modal — z-50, shown after successful checkout */}
      <BillingReceiptModal
        isOpen={isReceiptOpen}
        cartItems={cartItems}
        taxBreakdown={taxBreakdown}
        tableNumber={selectedTableNumber}
        customerName={crmCustomerName}
        customerPhone={crmCustomerPhone}
        whatsAppLink={receiptWaLink}
        onClose={handleReceiptClose}
      />
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Static page title and subtitle only.
function BillingPageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
      <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
    </div>
  );
}
