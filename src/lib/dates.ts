// ─── Date utility helpers (timezone-safe) ─────────────────────────────────────

/** Format a Date to YYYY-MM-DD in the user's local timezone */
export function toDateKey(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Get today's date key in local timezone */
export function todayKey(): string {
  return toDateKey(new Date());
}

/** Format "HH:MM" (24-hr) to "h:MM AM/PM" */
export function formatTime(value: string): string {
  if (!value) return "";
  const [h, m] = value.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${period}`;
}

/** Get a greeting based on time of day */
export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

/** Format today's date as a nice label */
export function todayLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}
