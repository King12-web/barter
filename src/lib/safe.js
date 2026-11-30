/* Helpers for showing stored data that may be missing or badly
   formed, so one odd record can't blank a whole page. */
export const text = (value, fallback = "") => (typeof value === "string" && value ? value : fallback);

export const list = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === "string") : []);

export const toDate = (value) => (typeof value?.toDate === "function" ? value.toDate() : null);

export function formatDateTime(value) {
  const date = toDate(value);
  if (date === null) return "Just now";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) +
    ", " + date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/* A profile's current suspension, or null. A date more than a year
   away stands for "until further notice". */
export function suspensionState(profile) {
  const until = toDate(profile?.suspendedUntil);
  if (until === null || until <= new Date()) return null;
  const indefinite = until.getTime() - Date.now() > 366 * 24 * 60 * 60 * 1000;
  const label = indefinite
    ? "further notice"
    : until.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return { until, indefinite, label, reason: text(profile.suspensionReason) };
}
