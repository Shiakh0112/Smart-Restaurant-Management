// RESPONSIBILITY: Root layout — Server Component only.
// Loads Inter font, wraps app in ThemeProvider and AppShell.
// No "use client" — data fetching and metadata only.
// DATA FLOW: layout.tsx → AppShellThemeProvider → AppShell → page content

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShellThemeProvider } from "@/components/AppShell/AppShellThemeProvider";
import { AppShell } from "@/components/AppShell/AppShell";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Smart POS 360",
  description: "Smart Restaurant Management & POS System",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={inter.variable}
      suppressHydrationWarning
      style={{ colorScheme: "dark" }}
    >
      <body className="min-h-screen bg-page text-text-primary antialiased" suppressHydrationWarning>
        <AppShellThemeProvider>
          <AppShell>{children}</AppShell>
        </AppShellThemeProvider>
      </body>
    </html>
  );
}
