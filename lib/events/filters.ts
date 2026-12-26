import type { Destination } from "../discovery/location";

export const eventTypes = [
  { value: "music", label: "Music & nightlife" },
  { value: "festival", label: "Festivals" },
  { value: "food", label: "Food & drink" },
  { value: "sports", label: "Sports & adventure" },
  { value: "culture", label: "Arts & culture" },
  { value: "networking", label: "Networking" },
  { value: "family", label: "Family" },
  { value: "other", label: "Other" },
] as const;
export const eventDates = [
  { value: "upcoming", label: "Upcoming" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "weekend", label: "This weekend" },
] as const;
export type EventType = typeof eventTypes[number]["value"];
export type EventDate = typeof eventDates[number]["value"];
export type EventFilters = { date: EventDate; type: EventType | "all" };

function first(input?: string | string[]) {
  return Array.isArray(input) ? input[0] : input;
}
export function parseEventFilters(search: Record<string, string | string[] | undefined>): EventFilters {
  return {
    date: eventDates.find(option => option.value === first(search.date))?.value ?? "upcoming",
    type: eventTypes.find(option => option.value === first(search.type))?.value ?? "all",
  };
}
export function parseEventPage(input?: string | string[]) {
  const value = Number(first(input));
  return Number.isInteger(value) && value > 0 ? Math.min(value, 1000) : 1;
}
export function eventsHref(destination: Destination | "", filters: EventFilters = { date: "upcoming", type: "all" }, page = 1) {
  const query = new URLSearchParams();
  if (destination) query.set("where", destination);
  if (filters.date !== "upcoming") query.set("date", filters.date);
  if (filters.type !== "all") query.set("type", filters.type);
  if (page > 1) query.set("page", String(page));
  return `/events${query.size ? "?" + query.toString() : ""}`;
}

/** Location-aware homepage event filters stay on the discovery page. */
export function homeEventsHref(destination: Destination | "", date: EventDate = "upcoming") {
  const query = new URLSearchParams();
  if (destination) query.set("where", destination);
  if (date !== "upcoming") query.set("date", date);
  return `/${query.size ? "?" + query.toString() : ""}#nearby`;
}

// Jamaica uses UTC-05:00 year-round. Calculate local midnight and use
// half-open [start, end) windows, independent of the server's timezone.
const dayMs = 86400000;
const jamaicaOffsetMs = 5 * 3600000;

export function eventDateRange(date: EventDate, now = new Date()) {
  if (date === "upcoming") return { start: now.toISOString(), end: undefined };
  const local = new Date(now.getTime() - jamaicaOffsetMs);
  const midnight = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) + jamaicaOffsetMs;
  let start = midnight;
  let end = midnight + dayMs;
  if (date === "tomorrow") {
    start += dayMs;
    end += dayMs;
  } else if (date === "weekend") {
    const day = local.getUTCDay();
    start = midnight + (day === 0 ? -1 : 6 - day) * dayMs;
    end = start + 2 * dayMs;
  }
  return { start: new Date(Math.max(start, now.getTime())).toISOString(), end: new Date(end).toISOString() };
}

export function safeHttpsUrl(input: string | null) {
  if (!input) return null;
  try {
    const url = new URL(input);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
