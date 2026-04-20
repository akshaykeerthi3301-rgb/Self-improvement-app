"use client";

import { useState, useEffect, useCallback } from "react";

/**
 * React hook that syncs state to localStorage.
 * Reads from storage on mount, writes on every update.
 */
export function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  // Read from localStorage on mount
  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item) {
        setStoredValue(JSON.parse(item));
      }
    } catch {
      // If error, use initial value
    }
  }, [key]);

  // Write to localStorage on every change
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue));
        } catch {
          // Storage full
        }
        return nextValue;
      });
    },
    [key]
  );

  return [storedValue, setValue];
}
