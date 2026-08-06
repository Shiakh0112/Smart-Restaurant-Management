"use client";

// RESPONSIBILITY: Generic type-safe localStorage hook with SSR safety and
// cross-tab real-time sync. No component should ever call localStorage directly.
// DATA FLOW: localStorage → useLocalStorage → component state → UI

import { useState, useEffect, useCallback } from "react";

/**
 * Type-safe localStorage hook with cross-tab sync.
 * SSR safe — returns initialValue on server, reads localStorage on client.
 *
 * @param key - localStorage key string
 * @param initialValue - fallback value if key doesn't exist
 * @returns [value, setValue, removeValue]
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void, () => void] {

  // Initialize state — SSR safe: window not available on server
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === "undefined") return initialValue;

    try {
      const item = window.localStorage.getItem(key);
      return item ? (JSON.parse(item) as T) : initialValue;
    } catch {
      return initialValue;
    }
  });

  /**
   * Saves value to localStorage and updates state.
   * Accepts direct value or updater function (same API as useState).
   */
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      if (typeof window === "undefined") return;

      try {
        setStoredValue((prev) => {
          const resolved = value instanceof Function ? value(prev) : value;
          window.localStorage.setItem(key, JSON.stringify(resolved));
          return resolved;
        });
      } catch {
        // localStorage full or blocked — silently fail, state still updates
      }
    },
    [key]
  );

  /**
   * Removes key from localStorage and resets state to initialValue.
   */
  const removeValue = useCallback(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch {
      // ignore
    }
  }, [key, initialValue]);

  // Cross-tab sync: listen for storage events from OTHER tabs
  // Why key + initialValue in deps: re-register listener if key changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    function handleStorageChange(event: StorageEvent) {
      if (event.key !== key) return;

      if (event.newValue === null) {
        // Key was removed in another tab
        setStoredValue(initialValue);
        return;
      }

      try {
        setStoredValue(JSON.parse(event.newValue) as T);
      } catch {
        setStoredValue(initialValue);
      }
    }

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
}
