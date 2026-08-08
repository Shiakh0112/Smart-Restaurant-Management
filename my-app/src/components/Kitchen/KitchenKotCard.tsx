"use client";

// RESPONSIBILITY: Renders a single KOT card for the Kitchen KDS.
// Shows table number, KOT id, station badge, live elapsed time, item list,
// per-item status pipeline, and prep time input.
// VOID_REQUESTED items flash red. Card left border = station color.
// Pure display component — no localStorage access.
// DATA FLOW: KitchenKotGrid → KitchenKotCard → KitchenStatusPipeline / KitchenPrepTimeInput → UI

import { useState, useEffect } from "react";
import { KitchenStatusPipeline } from "./KitchenStatusPipeline";
import { KitchenPrepTimeInput } from "./KitchenPrepTimeInput";
import type { KitchenKotCardProps, KitchenPipelineStep } from "./KitchenTypes";
import type { KotItemStatus } from "@/types/appTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const STATION_BORDER: Record<string, string> = {
  Kitchen: "border-l-warning",
  Bar:     "border-l-info",
  Bakery:  "border-l-success",
};

const STATION_BADGE: Record<string, string> = {
  Kitchen: "bg-warning-bg text-warning",
  Bar:     "bg-info-bg text-info",
  Bakery:  "bg-success-bg text-success",
};

// Pipeline-eligible statuses — these get the status pipeline UI
const PIPELINE_STATUSES: KotItemStatus[] = ["PENDING", "COOKING", "READY"];

const URGENT_ELAPSED_SEC = 1200 as const; // 20 minutes

// ─── Elapsed Time Helper ──────────────────────────────────────────────────────

function getElapsedLabel(timestamp: number, nowMs: number): string {
  const diffSec = Math.floor((nowMs - timestamp) / 1000);
  if (diffSec < 60) return `${diffSec}s`;
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  return `${mins}m ${secs}s`;
}

// ─── Component ────────────────────────────────────────────────────────────────

/**
 * Single KOT card for the Kitchen KDS grid.
 * Live elapsed timer updates every second.
 * VOID_REQUESTED items: animate-pulse red background flash.
 * Each item has a KitchenStatusPipeline for status progression.
 * PENDING KOTs show KitchenPrepTimeInput.
 */
export function KitchenKotCard({
  kot,
  onStatusChange,
  onPrepTimeSet,
  savingKey,
}: KitchenKotCardProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live elapsed timer — updates every second
  // Deps: [] — interval runs for the lifetime of this card
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const borderClass = STATION_BORDER[kot.station] ?? "border-l-border";
  const badgeClass  = STATION_BADGE[kot.station]  ?? "bg-card text-text-secondary";
  const elapsedSec  = Math.floor((nowMs - kot.timestamp) / 1000);
  const isUrgent    = elapsedSec >= URGENT_ELAPSED_SEC;

  // Show prep time input only if any item is still PENDING
  const hasPendingItem = kot.items.some((item) => item.status === "PENDING");

  return (
    <div
      className={[
        "flex flex-col gap-3 rounded-lg border border-border bg-card p-3",
        "border-l-4",
        borderClass,
      ].join(" ")}
    >
      {/* ── Header ── */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-[15px] font-bold text-text-primary">
            Table {kot.tableNumber}
          </span>
          <span className="text-[11px] text-text-secondary">
            KOT: {kot.kotId}
          </span>
        </div>

        <div className="flex flex-col items-end gap-1">
          {/* Station badge */}
          <span
            className={[
              "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              badgeClass,
            ].join(" ")}
          >
            {kot.station}
          </span>

          {/* Elapsed time — red + pulse when urgent */}
          <span
            className={[
              "text-[11px] font-semibold tabular-nums",
              isUrgent ? "animate-pulse text-danger" : "text-text-secondary",
            ].join(" ")}
          >
            {getElapsedLabel(kot.timestamp, nowMs)}
          </span>
        </div>
      </div>

      {/* ── Prep time input — only when PENDING items exist ── */}
      {hasPendingItem && (
        <KitchenPrepTimeInput
          currentMins={kot.prepTimeMins}
          onSet={(mins) => onPrepTimeSet(kot.orderId, mins)}
        />
      )}

      {/* ── Item list ── */}
      <ul className="flex flex-col gap-2">
        {kot.items.map((item) => {
          const isVoidRequested = item.status === "VOID_REQUESTED";
          const isPipelineItem  = (PIPELINE_STATUSES as string[]).includes(item.status);
          const itemSavingKey   = `${kot.kotId}-${item.itemId}`;
          const isSaving        = savingKey === itemSavingKey;

          return (
            <li
              key={item.itemId}
              className={[
                "flex flex-col gap-1.5 rounded-md px-2 py-1.5",
                isVoidRequested ? "animate-pulse bg-danger-bg" : "bg-page",
              ].join(" ")}
            >
              {/* Item name + qty + notes */}
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-[12px] font-medium text-text-primary">
                    {item.itemId} × {item.qty}
                  </span>
                  {item.notes && (
                    <span className="text-[11px] italic text-text-secondary">
                      {item.notes}
                    </span>
                  )}
                </div>

                {/* Saving spinner — shown while pessimistic save in progress */}
                {isSaving && (
                  <span className="text-[10px] text-text-secondary animate-pulse">
                    saving…
                  </span>
                )}
              </div>

              {/* Status pipeline — only for pipeline-eligible statuses */}
              {isPipelineItem && (
                <KitchenStatusPipeline
                  currentStatus={item.status}
                  isDisabled={isSaving}
                  onStatusChange={(newStatus: KitchenPipelineStep) =>
                    onStatusChange(kot.kotId, item.itemId, newStatus)
                  }
                />
              )}

              {/* Void badge — for VOID_REQUESTED / VOIDED (pipeline not shown) */}
              {!isPipelineItem && (
                <span className="w-fit rounded-full bg-danger-bg px-2 py-0.5 text-[10px] font-semibold uppercase text-danger">
                  {item.status.replace("_", " ")}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
