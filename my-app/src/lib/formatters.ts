// RESPONSIBILITY: Centralized number, currency, date, and time formatters.
// ALL formatting in the app must go through these functions — no component
// should call .toLocaleString() or hardcode format strings directly.
// DATA FLOW: raw numbers/timestamps → formatters.ts → display strings in UI
// Mainprompt Rule 21: Indian Numbering System (₹1,23,456.00), compact KPI format.

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const DATE_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const TIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

const DATETIME_FORMATTER = new Intl.DateTimeFormat("en-IN", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

/**
 * Formats a number as Indian Rupee currency.
 * @example formatCurrency(123456) → "₹1,23,456.00"
 */
export function formatCurrency(amount: number): string {
  return INR_FORMATTER.format(amount);
}

/**
 * Formats a number as compact Indian currency for KPI cards.
 * @example formatCurrencyCompact(1240000) → "₹12.4L"
 * @example formatCurrencyCompact(23000000) → "₹2.3Cr"
 * @example formatCurrencyCompact(12400) → "₹12.4K"
 */
export function formatCurrencyCompact(amount: number): string {
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(1)}Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(1)}L`;
  }
  if (amount >= 1_000) {
    return `₹${(amount / 1_000).toFixed(1)}K`;
  }
  return `₹${amount}`;
}

/**
 * Formats a number as a percentage string.
 * @param value - raw number e.g. 12.456
 * @param decimals - decimal places, default 1
 * @example formatPercent(12.456) → "12.5%"
 */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

/**
 * Formats a Unix ms timestamp as Indian date.
 * @example formatDate(1753401600000) → "25 Jul 2025"
 */
export function formatDate(timestamp: number): string {
  return DATE_FORMATTER.format(new Date(timestamp));
}

/**
 * Formats a Unix ms timestamp as 12-hour time.
 * @example formatTime(1753401600000) → "07:45 PM"
 */
export function formatTime(timestamp: number): string {
  return TIME_FORMATTER.format(new Date(timestamp));
}

/**
 * Formats a Unix ms timestamp as combined date + time.
 * @example formatDateTime(1753401600000) → "25 Jul 2025, 07:45 PM"
 */
export function formatDateTime(timestamp: number): string {
  return DATETIME_FORMATTER.format(new Date(timestamp));
}

/**
 * Formats a Unix ms timestamp as a human-readable relative time string.
 * Used for audit logs and order timestamps.
 * @example formatRelativeTime(Date.now() - 120000) → "2 min ago"
 * @example formatRelativeTime(Date.now() - 3700000) → "1 hr ago"
 */
export function formatRelativeTime(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHrs = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins} min ago`;
  if (diffHrs < 24) return `${diffHrs} hr ago`;
  if (diffDays === 1) return "Yesterday";
  return formatDate(timestamp);
}
