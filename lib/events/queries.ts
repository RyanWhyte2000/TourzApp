import { createServerSupabaseClient } from "@/lib/supabase/server";
import { demoPreviewEnabled, getDemoEvents } from "./demo";
import type { Destination } from "@/lib/discovery/location";
import { eventDateRange, type EventFilters, type EventType } from "./filters";

export type TourzEvent = {
  id: string;
  title: string;
  description: string | null;
  event_type: EventType;
  town: string;
  venue: string;
  starts_at: string;
  ends_at: string | null;
  image_url: string | null;
  organizer: string | null;
  ticket_url: string | null;
  price_from: number | null;
  currency: "JMD" | "USD";
};

export async function getEvents(destination: Destination | "", filters: EventFilters, page = 1, pageSize = 12) {
  if (demoPreviewEnabled()) return getDemoEvents(destination, filters, page, pageSize);
  const supabase = createServerSupabaseClient();
  const { start, end } = eventDateRange(filters.date);
  const offset = (page - 1) * pageSize;
  let query = supabase.from("tourz_events")
    .select("id,title,description,event_type,town,venue,starts_at,ends_at,image_url,organizer,ticket_url,price_from,currency")
    .eq("status", "published").gte("starts_at", start)
    .order("starts_at", { ascending: true }).order("id", { ascending: true });
  if (destination) query = query.eq("town", destination);
  if (filters.type !== "all") query = query.eq("event_type", filters.type);
  if (end) query = query.lt("starts_at", end);
  const { data, error } = await query.range(offset, offset + pageSize);
  if (error) throw new Error(`Unable to load events: ${error.message}`);
  const rows = (data ?? []) as TourzEvent[];
  return { items: rows.slice(0, pageSize), hasMore: rows.length > pageSize };
}

export async function loadEvents(destination: Destination | "", filters: EventFilters, page = 1, pageSize = 12) {
  return getEvents(destination, filters, page, pageSize).catch(error => {
    console.error("Event discovery could not load", error);
    return null;
  });
}
