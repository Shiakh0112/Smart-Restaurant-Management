"use client";

// RESPONSIBILITY: Renders the full sidebar — nav groups, nav items, mobile overlay.
// No state logic here — all state comes from useAppShellSidebar via props.
// DATA FLOW: AppShellConstants → AppShellSidebar → AppShellSidebarNavItem

import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { APP_SHELL_NAV_GROUPS } from "@/components/AppShell/AppShellConstants";
import { AppShellSidebarNavItem } from "@/components/AppShell/AppShellSidebarNavItem";
import type { AppShellSidebarProps } from "@/components/AppShell/AppShellTypes";

export function AppShellSidebar({ isOpen, onClose }: AppShellSidebarProps) {
  const pathname = usePathname();

  // Sidebar width: 240px expanded, 60px collapsed (icon-only)
  const sidebarWidth = isOpen ? "w-60" : "w-[60px]";

  return (
    <>
      {/* Mobile overlay backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar panel */}
      <aside
        data-sidebar
        className={[
          "fixed left-0 top-16 z-40 flex h-[calc(100vh-64px)] flex-col",
          "border-r border-border bg-sidebar",
          "transition-all duration-200 ease-in-out",
          // Mobile: hidden by default, shown as overlay when isMobileOpen
          "max-lg:translate-x-0",
          isOpen ? sidebarWidth : "max-lg:-translate-x-full lg:w-[60px]",
          "lg:translate-x-0",
          isOpen ? "lg:w-60" : "lg:w-[60px]",
        ]
          .filter(Boolean)
          .join(" ")}
      >
        {/* Mobile close button */}
        <div className="flex items-center justify-end px-3 py-2 lg:hidden">
          <button
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Nav groups — scrollable */}
        <nav
          className="flex-1 overflow-y-auto px-2 py-2"
          aria-label="Main navigation"
        >
          {APP_SHELL_NAV_GROUPS.map((group) => (
            <div key={group.groupLabel ?? "top"} className="mb-4">
              {/* Group label — hidden when collapsed */}
              {group.groupLabel && !isOpen && null}
              {group.groupLabel && isOpen && (
                <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-text-secondary">
                  {group.groupLabel}
                </p>
              )}
              {/* Divider when collapsed */}
              {group.groupLabel && !isOpen && (
                <div className="my-2 border-t border-border" />
              )}

              <ul className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <AppShellSidebarNavItem
                      item={item}
                      isCollapsed={!isOpen}
                      isActive={pathname === item.href}
                      onClick={() => {
                        // Close mobile drawer on nav click
                        if (window.innerWidth < 1024) onClose();
                      }}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
