// ─── LocalStorage helpers with SSR safety ─────────────────────────────────────

const isBrowser = typeof window !== "undefined";

export function loadJSON<T>(key: string, fallback: T): T {
  if (!isBrowser) return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJSON<T>(key: string, value: T): void {
  if (!isBrowser) return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable — silently ignore
  }
}

// Storage keys
export const STORAGE_KEYS = {
  TASKS: "adhd-cal-tasks",
  EVENTS: "adhd-cal-events",
  ALARMS: "adhd-cal-alarms",
  SETTINGS: "adhd-cal-settings",
} as const;
