"use client";

// RESPONSIBILITY: Admin Table QR Standee Generator page shell.
// Reads tables from localStorage, passes to AdminQrGenerator.
// DATA FLOW: localStorage(app_tables) → AdminQrGenerator → QR canvas grid

import { useEffect, useState } from "react";
import { AdminQrGenerator } from "@/components/Admin/AdminQrGenerator";
import { STORAGE_KEYS } from "@/lib/localStorageSeeder";
import type { AppTable } from "@/types/appTypes";

// ─── Constants (Rule 35: No magic strings) ────────────────────────────────────

const PAGE_TITLE    = "Table QR Standee Generator"                              as const;
const PAGE_SUBTITLE = "Generate and print QR codes for customer self-ordering"  as const;

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function AdminQrPage() {
  const [tables,     setTables]     = useState<AppTable[]>([]);
  const [isMounted,  setIsMounted]  = useState(false);

  // Deps: [] — read tables once on mount
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEYS.TABLES);
      setTables(raw ? (JSON.parse(raw) as AppTable[]) : []);
    } catch {
      setTables([]);
    }
    setIsMounted(true);
  }, []);

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-[22px] font-bold text-text-primary">{PAGE_TITLE}</h1>
        <p className="text-sm text-text-secondary">{PAGE_SUBTITLE}</p>
      </div>

      {/* Content */}
      {!isMounted ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="skeleton h-52 rounded-xl" />
          ))}
        </div>
      ) : (
        <AdminQrGenerator tables={tables} />
      )}
    </div>
  );
}
