"use client";

// RESPONSIBILITY: Renders the fixed top header — logo, sidebar toggle,
// branch name, theme toggle, notification bell, user avatar.
// No sidebar state logic — receives toggle handler via props.
// DATA FLOW: useAppShellSidebar → AppShellHeader (toggle fn as prop) → JSX

import { Menu, UtensilsCrossed, ChevronDown, Sun, Moon, Bell, User } from "lucide-react";
import { APP_SHELL_DEFAULT_BRANCH } from "@/components/AppShell/AppShellConstants";
import { useAppShellTheme } from "@/components/AppShell/AppShellThemeProvider";
import type { AppShellHeaderProps } from "@/components/AppShell/AppShellTypes";

export function AppShellHeader({ onMenuClick }: AppShellHeaderProps) {
  const { theme, toggleTheme } = useAppShellTheme();

  return (
    <header
      data-header
      className="fixed left-0 right-0 top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-header/80 px-4 backdrop-blur-md"
    >
      {/* Left: Hamburger + Logo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Toggle sidebar"
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-primary/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2">
          <UtensilsCrossed size={22} className="text-primary" aria-hidden="true" />
          <span className="text-base font-bold text-text-primary">
            Smart POS 360
          </span>
        </div>
      </div>

      {/* Right: Branch, Theme, Bell, Avatar */}
      <div className="flex items-center gap-1">
        {/* Branch Name */}
        <button
          aria-label="Select branch"
          className="hidden items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-text-secondary transition-colors hover:bg-primary/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex"
        >
          <span>{APP_SHELL_DEFAULT_BRANCH}</span>
          <ChevronDown size={14} aria-hidden="true" />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-primary/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {theme === "dark" ? (
            <Sun size={18} aria-hidden="true" />
          ) : (
            <Moon size={18} aria-hidden="true" />
          )}
        </button>

        {/* Notification Bell */}
        <button
          aria-label="Notifications"
          className="rounded-md p-2 text-text-secondary transition-colors hover:bg-primary/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <Bell size={18} aria-hidden="true" />
        </button>

        {/* User Avatar */}
        <button
          aria-label="User menu"
          className="ml-1 flex items-center gap-2 rounded-md px-2 py-1.5 text-text-secondary transition-colors hover:bg-primary/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 text-primary">
            <User size={16} aria-hidden="true" />
          </div>
          <ChevronDown size={14} className="hidden sm:block" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
