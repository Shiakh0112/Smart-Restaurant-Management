"use client";

// RESPONSIBILITY: Live order status tracker for customer QR view.
// Shows 3-step progress (Received → Cooking → Ready) derived from KOT item statuses.
// Auto-advances to FEEDBACK view when all items are READY.
// DATA FLOW: useCustomerOrder (orders polling) → customer/page.tsx → CustomerOrderStatus → UI

import { useEffect, useMemo } from "react";
import { CheckCircle, ChefHat, Clock, Utensils } from "lucide-react";
import type { AppOrder } from "@/types/appTypes";
import type { CustomerOrderStatusProps, CustomerOrderPhase } from "@/components/Customer/CustomerTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const READY_CHECK_INTERVAL_MS = 5_000 as const;

const PHASE_STEPS: {
  phase:    CustomerOrderPhase;
  label:    string;
  sublabel: string;
  icon:     React.ElementType;
}[] = [
  { phase: "RECEIVED", label: "Order Received",  sublabel: "Kitchen has your order",    icon: CheckCircle },
  { phase: "COOKING",  label: "Being Prepared",  sublabel: "Chef is cooking your food", icon: ChefHat     },
  { phase: "READY",    label: "Ready to Serve",  sublabel: "Your food is on the way!",  icon: Utensils    },
];

// ─── Pure Helpers ─────────────────────────────────────────────────────────────

function derivePhase(order: AppOrder): CustomerOrderPhase {
  const allItems = order.kots.flatMap((k) => k.items);
  const visible  = allItems.filter((i) => i.status !== "VOIDED");

  if (visible.length === 0) return "RECEIVED";

  const allReady   = visible.every((i) => i.status === "READY");
  const anyCooking = visible.some((i) => i.status === "COOKING" || i.status === "READY");

  if (allReady)   return "READY";
  if (anyCooking) return "COOKING";
  return "RECEIVED";
}

function phaseIndex(phase: CustomerOrderPhase): number {
  const map: Record<CustomerOrderPhase, number> = {
    RECEIVED:  0,
    COOKING:   1,
    READY:     2,
    COMPLETED: 2,
  };
  return map[phase];
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Single step indicator in the progress tracker.
function StepIndicator({
  step,
  currentIndex,
  stepIndex,
}: {
  step:         typeof PHASE_STEPS[number];
  currentIndex: number;
  stepIndex:    number;
}) {
  const isDone    = stepIndex < currentIndex;
  const isActive  = stepIndex === currentIndex;
  const isPending = stepIndex > currentIndex;

  const Icon = step.icon;

  return (
    <div className="flex flex-col items-center gap-2 flex-1">
      {/* Circle */}
      <div
        className={[
          "flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all duration-500",
          isDone   ? "border-success bg-success-bg text-success"  : "",
          isActive ? "border-primary bg-primary-subtle text-primary animate-pulse" : "",
          isPending? "border-border bg-card text-text-disabled"   : "",
        ].join(" ")}
      >
        <Icon size={20} />
      </div>

      {/* Label */}
      <div className="text-center">
        <p className={[
          "text-[12px] font-semibold",
          isDone || isActive ? "text-text-primary" : "text-text-disabled",
        ].join(" ")}>
          {step.label}
        </p>
        {isActive && (
          <p className="text-[10px] text-text-secondary mt-0.5">{step.sublabel}</p>
        )}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CustomerOrderStatus({
  order,
  tableNumber,
  onComplete,
}: CustomerOrderStatusProps) {
  const currentPhase = useMemo(() => derivePhase(order), [order]);
  const currentIndex = phaseIndex(currentPhase);

  // Auto-advance to feedback when READY
  // Deps: currentPhase, onComplete — re-check when phase changes
  useEffect(() => {
    if (currentPhase !== "READY") return;

    const timer = setTimeout(() => {
      onComplete();
    }, READY_CHECK_INTERVAL_MS);

    return () => clearTimeout(timer);
  }, [currentPhase, onComplete]);

  // Build order summary from KOT items
  const orderSummary = useMemo(() => {
    const itemMap = new Map<string, number>();
    for (const kot of order.kots) {
      for (const item of kot.items) {
        if (item.status === "VOIDED") continue;
        itemMap.set(item.itemId, (itemMap.get(item.itemId) ?? 0) + item.qty);
      }
    }
    return itemMap;
  }, [order]);

  return (
    <div className="flex flex-col gap-6 py-4">

      {/* Header */}
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary-subtle">
          <Clock size={28} className="text-primary" />
        </div>
        <h1 className="text-[22px] font-bold text-text-primary">Order Placed!</h1>
        <p className="mt-1 text-[14px] text-text-secondary">
          Table <span className="font-semibold text-text-primary">{tableNumber}</span>
        </p>
        <p className="text-[12px] text-text-disabled mt-0.5">
          Order #{order.id.slice(-6).toUpperCase()}
        </p>
      </div>

      {/* Progress tracker */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="flex items-start gap-0">
          {PHASE_STEPS.map((step, idx) => (
            <div key={step.phase} className="flex items-center flex-1">
              <StepIndicator
                step={step}
                currentIndex={currentIndex}
                stepIndex={idx}
              />
              {/* Connector line */}
              {idx < PHASE_STEPS.length - 1 && (
                <div
                  className={[
                    "h-0.5 flex-1 -mt-6 transition-all duration-500",
                    idx < currentIndex ? "bg-success" : "bg-border",
                  ].join(" ")}
                />
              )}
            </div>
          ))}
        </div>

        {/* Status message */}
        <div className={[
          "mt-4 rounded-xl px-4 py-3 text-center text-[13px] font-semibold",
          currentPhase === "READY"
            ? "bg-success-bg text-success"
            : "bg-primary-subtle text-primary",
        ].join(" ")}>
          {currentPhase === "RECEIVED" && "⏳ Waiting for kitchen to start…"}
          {currentPhase === "COOKING"  && "👨‍🍳 Your food is being prepared…"}
          {currentPhase === "READY"    && "🎉 Your food is ready! Enjoy your meal!"}
        </div>
      </div>

      {/* Order summary */}
      <div className="rounded-2xl border border-border bg-card p-5 flex flex-col gap-3">
        <p className="text-[13px] font-semibold text-text-secondary uppercase tracking-wide">
          Order Summary
        </p>
        {orderSummary.size === 0 ? (
          <p className="text-[13px] text-text-disabled">No items</p>
        ) : (
          Array.from(orderSummary.entries()).map(([itemId, qty]) => (
            <div key={itemId} className="flex items-center justify-between">
              <p className="text-[13px] text-text-primary">{itemId}</p>
              <span className="text-[12px] font-semibold text-text-secondary">×{qty}</span>
            </div>
          ))
        )}
      </div>

      {/* Auto-advance note */}
      {currentPhase === "READY" && (
        <p className="text-center text-[12px] text-text-secondary">
          Redirecting to feedback in a few seconds…
        </p>
      )}
    </div>
  );
}
