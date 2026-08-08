"use client";

// RESPONSIBILITY: Admin Dashboard page shell.
// Composes AdminKpiGrid + AdminRevenueChart + AdminPaymentDonut.
// All data logic delegated to useAdminDashboard hook.
// isMounted guard prevents SSR/client hydration mismatch.
// DATA FLOW: useAdminDashboard → kpiCards + dailyStats + paymentSplit
//            → AdminKpiGrid + AdminRevenueChart + AdminPaymentDonut → UI

import { useState, useEffect } from "react";
import { useAdminDashboard } from "@/hooks/useAdminDashboard";
import { AdminKpiGrid, AdminKpiCardSkeleton } from "@/components/Admin/AdminKpiGrid";
import { AdminRevenueChart } from "@/components/Admin/AdminRevenueChart";
import { AdminPaymentDonut } from "@/components/Admin/AdminPaymentDonut";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE       = "Admin Dashboard"                        as const;
const PAGE_SUBTITLE    = "Live analytics and operations overview"  as const;
const SKELETON_COUNT   = 6                                        as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminPage() {
  // isMounted guard — prevents SSR/client hydration mismatch
  // Deps: [] — run once on mount only
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Rule 6: All data + calculation logic in hook — page is pure shell
  const { kpiCards, dailyStats, paymentSplit, totalTransactions } = useAdminDashboard();

  // ── Skeleton — shown before client mounts ─────────────────────────────────
  if (!isMounted) {
    return (
      <div className="flex flex-col gap-6">
        <AdminPageHeader />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
            <AdminKpiCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
          <div className="skeleton h-[308px] rounded-lg" />
          <div className="skeleton h-[308px] rounded-lg" />
        </div>
      </div>
    );
  }

  // ── Full render ────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader />

      {/* KPI Cards — top row */}
      <AdminKpiGrid cards={kpiCards} />

      {/* Charts row — Revenue bar+line left, Payment donut right */}
      {/* Mobile: stacked. lg+: side-by-side */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <AdminRevenueChart dailyStats={dailyStats} />
        <AdminPaymentDonut
          paymentSplit={paymentSplit}
          totalTransactions={totalTransactions}
        />
      </div>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

// RESPONSIBILITY: Static page title and subtitle only.
function AdminPageHeader() {
  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
      <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
    </div>
  );
}
