"use client";

// RESPONSIBILITY: Customer QR self-ordering page shell.
// Standalone mobile page — no AppShell, no sidebar, no header.
// Reads ?table= from URL, routes between MENU → ORDER_STATUS → FEEDBACK → THANK_YOU views.
// DATA FLOW: URL(?table) → useCustomerOrder → customer/page.tsx → Customer* components

import { useState } from "react";
import { useCustomerOrder } from "@/hooks/useCustomerOrder";
import { CustomerMenuBrowser } from "@/components/Customer/CustomerMenuBrowser";
import { CustomerCartDrawer } from "@/components/Customer/CustomerCartDrawer";
import { CustomerOrderStatus } from "@/components/Customer/CustomerOrderStatus";
import { CustomerFeedbackForm } from "@/components/Customer/CustomerFeedbackForm";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const VIEW_MENU         = "MENU"         as const;
const VIEW_ORDER_STATUS = "ORDER_STATUS" as const;
const VIEW_FEEDBACK     = "FEEDBACK"     as const;
const VIEW_THANK_YOU    = "THANK_YOU"    as const;

// ─── Thank You Screen ─────────────────────────────────────────────────────────

// RESPONSIBILITY: Final thank-you screen shown after feedback submission.
function ThankYouScreen({ tableNumber }: { tableNumber: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center gap-5">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-success-bg text-[40px]">
        🙏
      </div>
      <div>
        <h1 className="text-[24px] font-bold text-text-primary">Thank You!</h1>
        <p className="mt-2 text-[14px] text-text-secondary">
          Your feedback helps us serve you better.
        </p>
        <p className="mt-1 text-[13px] text-text-disabled">
          Table {tableNumber} · Have a great meal!
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card px-6 py-4 text-[13px] text-text-secondary">
        Please wait for your server to bring the bill.
      </div>
    </div>
  );
}

// ─── No Table Error Screen ────────────────────────────────────────────────────

// RESPONSIBILITY: Shown when no valid ?table= param is found in URL.
function NoTableScreen() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6 text-center gap-4">
      <div className="text-[48px]">🪑</div>
      <h1 className="text-[20px] font-bold text-text-primary">Invalid QR Code</h1>
      <p className="text-[14px] text-text-secondary">
        Please scan the QR code on your table to start ordering.
      </p>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CustomerPage() {
  const {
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
  } = useCustomerOrder();

  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);

  // Hydration guard
  if (!isMounted) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // No table param in URL
  if (!tableNumber) {
    return <NoTableScreen />;
  }

  // ── THANK_YOU view ─────────────────────────────────────────────────────────
  if (pageView === VIEW_THANK_YOU) {
    return <ThankYouScreen tableNumber={tableNumber} />;
  }

  // ── FEEDBACK view ──────────────────────────────────────────────────────────
  if (pageView === VIEW_FEEDBACK) {
    return (
      <CustomerFeedbackForm
        orderId={activeOrder?.id ?? ""}
        tableNumber={tableNumber}
        onSubmit={submitFeedback}
        isSubmitting={isSubmitting}
      />
    );
  }

  // ── ORDER_STATUS view ──────────────────────────────────────────────────────
  if (pageView === VIEW_ORDER_STATUS && activeOrder) {
    return (
      <CustomerOrderStatus
        order={activeOrder}
        tableNumber={tableNumber}
        onComplete={handleComplete}
      />
    );
  }

  // ── MENU view (default) ────────────────────────────────────────────────────
  return (
    <>
      <CustomerMenuBrowser
        menuItems={menuItems}
        cart={cart}
        onAddToCart={addToCart}
        onOpenCart={() => setIsCartOpen(true)}
      />

      <CustomerCartDrawer
        isOpen={isCartOpen}
        cart={cart}
        isSubmitting={isSubmitting}
        onClose={() => setIsCartOpen(false)}
        onUpdateQty={updateQty}
        onUpdateNotes={updateNotes}
        onRemove={removeFromCart}
        onPlaceOrder={async () => {
          await submitOrder();
          setIsCartOpen(false);
        }}
      />
    </>
  );
}
