import assert from "node:assert/strict";
import { test } from "node:test";
import { eventDateRange, eventsHref, homeEventsHref, parseEventFilters, parseEventPage, safeHttpsUrl } from "../lib/events/filters";

test("date filters use Jamaican midnight, not UTC midnight", () => {
  const now = new Date("2026-12-26T02:00:00Z"); // Friday 9 PM in Jamaica
  assert.deepEqual(eventDateRange("today", now), { start: "2026-12-26T02:00:00.000Z", end: "2026-12-26T05:00:00.000Z" });
  assert.deepEqual(eventDateRange("tomorrow", now), { start: "2026-12-26T05:00:00.000Z", end: "2026-12-27T05:00:00.000Z" });
  assert.deepEqual(eventDateRange("weekend", now), { start: "2026-12-26T05:00:00.000Z", end: "2026-12-28T05:00:00.000Z" });
  assert.deepEqual(eventDateRange("upcoming", now), { start: now.toISOString(), end: undefined });
});
test("Sunday's remaining weekend ends at Monday local midnight", () => {
  const now = new Date("2026-12-27T20:00:00Z");
  assert.deepEqual(eventDateRange("weekend", now), { start: now.toISOString(), end: "2026-12-28T05:00:00.000Z" });
});
test("Monday selects the following weekend", () => {
  assert.deepEqual(eventDateRange("weekend", new Date("2026-12-28T05:00:00Z")), {
    start: "2027-01-02T05:00:00.000Z", end: "2027-01-04T05:00:00.000Z",
  });
});
test("filters and page reject unknown or invalid values", () => {
  assert.deepEqual(parseEventFilters({ date: "nonsense", type: "unknown" }), { date: "upcoming", type: "all" });
  assert.deepEqual(parseEventFilters({ date: ["today", "tomorrow"], type: "music" }), { date: "today", type: "music" });
  assert.equal(parseEventPage("-1"), 1);
  assert.equal(parseEventPage("1.3"), 1);
  assert.equal(parseEventPage("2000"), 1000);
});
test("location and filter changes preserve supported query parameters", () => {
  assert.equal(eventsHref("Montego Bay", { date: "weekend", type: "music" }, 2), "/events?where=Montego+Bay&date=weekend&type=music&page=2");
  assert.equal(eventsHref("", { date: "today", type: "food" }), "/events?date=today&type=food");
  assert.equal(eventsHref(""), "/events");
});
test("flyer and ticket URLs must use HTTPS without embedded credentials", () => {
  assert.equal(safeHttpsUrl("javascript:alert(1)"), null);
  assert.equal(safeHttpsUrl("https://user:pw@example.com"), null);
  assert.equal(safeHttpsUrl("http://example.com"), null);
  assert.equal(safeHttpsUrl("https://example.com/event"), "https://example.com/event");
});

test("homepage event date filters preserve location and discovery anchor", () => {
  assert.equal(homeEventsHref("Kingston", "today"), "/?where=Kingston&date=today#nearby");
  assert.equal(homeEventsHref("Kingston"), "/?where=Kingston#nearby");
  assert.equal(homeEventsHref("", "weekend"), "/?date=weekend#nearby");
});
