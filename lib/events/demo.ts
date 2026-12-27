import { eventDateRange, type EventFilters, type EventType } from "./filters";
import type { Destination } from "../discovery/location";
import type { TourzEvent } from "./queries";

export const demoOrganizer = "Tourz Demo — fictional test data";
export const demoTitlePrefix = "[DEMO] ";
const idPrefix = "746f7572-7a64-4000-8000-";

type DemoRow = TourzEvent & { status: "published" };
type Template = [Destination, EventType, string, string, number, string];

const templates: readonly Template[] = [
  ["Kingston", "music", "Rooftop Rhythms", "Demo rooftop studio", 3500, "An imaginary evening of island-inspired dance and live DJ sets."],
  ["Kingston", "culture", "Canvas & Colour", "Demo arts courtyard", 1800, "A fictional hands-on exhibition and community art workshop."],
  ["Montego Bay", "festival", "Island Lights", "Demo seaside garden", 5000, "A sample evening festival with imagined light installations and food stalls."],
  ["Montego Bay", "food", "Taste of the Bay", "Demo tasting hall", 2500, "An imaginary tasting market for testing food-event discovery."],
  ["Negril", "music", "Sunset Sessions", "Demo beach pavilion", 4000, "A fictional sunset concert with a relaxed beach atmosphere."],
  ["Negril", "sports", "Coastal Adventure", "Demo adventure centre", 6000, "A sample guided outdoor adventure with imagined coastal activities."],
  ["Ocho Rios", "family", "Island Family Fun", "Demo family park", 1200, "An imaginary family day with games and creative activities."],
  ["Ocho Rios", "sports", "Trail & Tide", "Demo outdoor hub", 4500, "A fictional outdoor activity day for testing adventure filters."],
  ["Port Antonio", "culture", "Harbour Art Walk", "Demo gallery lane", 0, "A sample free community art walk with imaginary exhibitions."],
  ["Port Antonio", "food", "Garden Table", "Demo garden kitchen", 2800, "A fictional garden-inspired tasting experience."],
  ["Falmouth", "festival", "Heritage Colours", "Demo heritage square", 2000, "An imaginary cultural celebration with craft displays."],
  ["Falmouth", "networking", "Creative Connections", "Demo meeting space", 1000, "A sample meetup for imagined local creative businesses."],
  ["Runaway Bay", "music", "Evening Echoes", "Demo coastal lounge", 3000, "A fictional acoustic music evening beside an imagined coast."],
  ["Runaway Bay", "family", "Kite & Craft Day", "Demo recreation field", 0, "A sample free family gathering with craft activities."],
  ["Treasure Beach", "food", "Harvest & Heat", "Demo community kitchen", 3200, "An imaginary cooking showcase featuring island-inspired flavours."],
  ["Treasure Beach", "other", "Slow Island Morning", "Demo wellness garden", 1500, "A fictional relaxed morning of creative and wellbeing activities."],
  ["Mandeville", "networking", "Highland Ideas", "Demo conference room", 0, "An imaginary free networking event for local entrepreneurs."],
  ["Mandeville", "culture", "Highland Stories", "Demo storytelling studio", 1200, "A fictional storytelling and heritage workshop."],
  ["Spanish Town", "festival", "Courtyard Celebration", "Demo community courtyard", 2000, "A sample celebration with imagined performances and art."],
  ["Spanish Town", "family", "Little Explorers", "Demo learning centre", 800, "A fictional creative learning day for families."],
];

/** Reserved IDs make rerunning the local seed safe and predictable. */
export function isDemoEvent(event: Pick<TourzEvent, "id" | "title" | "organizer">) {
  return event.id.startsWith(idPrefix) && event.title.startsWith(demoTitlePrefix) && event.organizer === demoOrganizer;
}

export function makeDemoEvents(now = new Date()): DemoRow[] {
  const tomorrow = Date.parse(eventDateRange("tomorrow", now).start);
  const todayEnd = Date.parse(eventDateRange("today", now).end!);
  const weekend = eventDateRange("weekend", now);
  const weekendStart = Date.parse(weekend.start);
  const weekendEnd = Date.parse(weekend.end!);
  const hour = 3600000;
  const day = 24 * hour;

  return templates.map(([town, type, title, venue, price, description], i) => {
    // At least one event tomorrow in every town; today, weekend and later
    // dates for the others. Today remains in the future even near midnight.
    const start = i % 2 === 0
      ? tomorrow + (10 + (i / 2) % 8) * hour
      : i <= 3
        ? now.getTime() + Math.floor((todayEnd - now.getTime()) / 2)
        : i <= 9 && weekendEnd > weekendStart
          ? weekendStart + Math.floor((weekendEnd - weekendStart) / 2)
          : tomorrow + (3 + i) * day + 15 * hour;
    return {
      id: idPrefix + (i + 1).toString(16).padStart(12, "0"),
      title: demoTitlePrefix + title,
      description: "FICTIONAL TEST EVENT. No real event or booking exists. " + description,
      event_type: type, town, venue,
      starts_at: new Date(start).toISOString(),
      ends_at: new Date(start + 3 * hour).toISOString(),
      image_url: null, organizer: demoOrganizer, ticket_url: null,
      price_from: price, currency: "JMD", status: "published",
    };
  });
}

/** Explicit server-only opt-in: a production build can never use the preview. */
export function demoPreviewEnabled(env = process.env) {
  return env.NODE_ENV === "development" && env.TOURZ_DEMO_EVENTS === "1";
}

export function getDemoEvents(destination: Destination | "", filters: EventFilters, page = 1, pageSize = 12, now = new Date()) {
  const { start, end } = eventDateRange(filters.date, now);
  const rows = makeDemoEvents(now).filter(event =>
    (!destination || event.town === destination) &&
    (filters.type === "all" || event.event_type === filters.type) &&
    event.starts_at >= start && (!end || event.starts_at < end)
  ).sort((a, b) => a.starts_at.localeCompare(b.starts_at) || a.id.localeCompare(b.id));
  const offset = (page - 1) * pageSize;
  return { items: rows.slice(offset, offset + pageSize), hasMore: rows.length > offset + pageSize };
}
