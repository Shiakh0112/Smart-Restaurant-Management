"use client";

// RESPONSIBILITY: Composes the full app shell — header + sidebar + main content.
// Owns sidebar state via useAppShellSidebar hook. Runs seed data initializer once on mount.
// For standalone routes like /customer, shell UI is hidden but component stays mounted
// so state (sidebar collapsed/expanded) is never lost on navigation.
// DATA FLOW: initializeLocalStorageSeeds → useAppShellSidebar → AppShellHeader + AppShellSidebar → main content

import { useEffect } from "react";
import { useAppShellSidebar } from "@/components/AppShell/useAppShellSidebar";
import { AppShellHeader } from "@/components/AppShell/AppShellHeader";
import { AppShellSidebar } from "@/components/AppShell/AppShellSidebar";
import { initializeLocalStorageSeeds } from "@/lib/localStorageSeeder";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const { isCollapsed, isMobileOpen, toggleCollapsed, openMobile, closeMobile } =
    useAppShellSidebar();

  // Run seed initializer once on client mount — skips if data already exists
  // Why empty deps: only needs to run once on mount
  useEffect(() => {
    initializeLocalStorageSeeds();
  }, []);

  // On mobile: hamburger opens mobile drawer
  // On desktop: hamburger toggles collapsed/expanded
  function handleMenuClick() {
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      openMobile();
    } else {
      toggleCollapsed();
    }
  }

  const sidebarOpen = isMobileOpen || !isCollapsed;
  const mainMargin = isCollapsed ? "lg:ml-[60px]" : "lg:ml-60";

  return (
    <>
      <AppShellHeader
        onMenuClick={handleMenuClick}
        isSidebarCollapsed={isCollapsed}
      />

      <AppShellSidebar
        isOpen={sidebarOpen}
        onClose={closeMobile}
      />

      <main
        className={[
          "min-h-screen pt-16 transition-all duration-200 ease-in-out",
          "bg-page text-text-primary",
          mainMargin,
        ].join(" ")}
      >
        <div className="p-6">{children}</div>
      </main>
    </>
  );
}
