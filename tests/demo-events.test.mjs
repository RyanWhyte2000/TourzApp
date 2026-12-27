import assert from "node:assert/strict";
import { test } from "node:test";
import { createJiti } from "jiti";
import { localSeedConfig, seedLocal } from "../scripts/demo-events.mjs";
const jiti = createJiti(import.meta.url);
const { makeDemoEvents, isDemoEvent, getDemoEvents, demoPreviewEnabled } = jiti("../lib/events/demo.ts");
const { destinations } = jiti("../lib/discovery/location.ts");
const { eventTypes, eventDateRange } = jiti("../lib/events/filters.ts");
const now = new Date("2026-12-26T23:30:00Z");
const localEnv = { TOURZ_LOCAL_SUPABASE_URL: "http://127.0.0.1:54321", TOURZ_LOCAL_SUPABASE_SERVICE_ROLE_KEY: "fake-local-test-key" };

test("twenty schema-compatible test events, two across every supported town, all categories", () => {
  const rows = makeDemoEvents(now);
  assert.equal(rows.length, 20);
  assert.equal(new Set(rows.map(row => row.id)).size, 20);
  assert.deepEqual(new Set(rows.map(row => row.event_type)), new Set(eventTypes.map(t => t.value)));
  for (const town of destinations) assert.equal(rows.filter(r => r.town === town.name).length, 2);
  for (const row of rows) {
    assert.match(row.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    assert.ok(isDemoEvent(row));
    assert.ok(row.description.includes("FICTIONAL TEST EVENT"));
    assert.equal(row.ticket_url, null);
    assert.equal(row.status, "published");
    assert.ok(row.starts_at > now.toISOString());
    assert.ok(row.ends_at > row.starts_at);
    assert.ok(row.price_from >= 0);
    assert.equal(row.currency, "JMD");
  }
  assert.deepEqual(makeDemoEvents(new Date("2027-01-23T12:00:00Z")).map(r=>r.id), rows.map(r=>r.id));
});

test("preview honours location, category, Jamaican date boundaries, sort and pagination", () => {
  for (const date of ["today", "tomorrow", "weekend", "upcoming"]) {
    const result = getDemoEvents("", { date, type: "all" }, 1, 20, now);
    const range = eventDateRange(date, now);
    assert.ok(result.items.length);
    assert.ok(result.items.every(r => r.starts_at >= range.start && (!range.end || r.starts_at < range.end)));
  }
  const filtered = getDemoEvents("Kingston", { date: "tomorrow", type: "music" }, 1, 12, now);
  assert.equal(filtered.items.length, 1);
  assert.equal(filtered.items[0].town, "Kingston");
  assert.equal(filtered.items[0].event_type, "music");
  const first = getDemoEvents("", {date:"upcoming",type:"all"},1,12,now);
  const second = getDemoEvents("", {date:"upcoming",type:"all"},2,12,now);
  assert.equal(first.hasMore, true);
  assert.equal(second.hasMore, false);
  assert.equal(new Set([...first.items,...second.items].map(r=>r.id)).size,20);
});

test("production preview is impossible; local seed fails before contacting any remote host", async () => {
  assert.equal(demoPreviewEnabled({ NODE_ENV:"production", TOURZ_DEMO_EVENTS:"1" }), false);
  assert.equal(demoPreviewEnabled({ NODE_ENV:"development", TOURZ_DEMO_EVENTS:"1" }), true);
  assert.equal(demoPreviewEnabled({ NODE_ENV:"development" }), false);
  for (const bad of ["https://project.supabase.co", "http://localhost:54321@evil.com", "http://127.0.0.1:54321/redirect"]) {
    await assert.rejects(seedLocal({...localEnv, TOURZ_LOCAL_SUPABASE_URL:bad}, () => assert.fail("unexpected request")), /local Supabase only/);
  }
  assert.throws(()=>localSeedConfig({...localEnv,NODE_ENV:"production"}), /disabled in production/);
  assert.throws(()=>localSeedConfig({TOURZ_LOCAL_SUPABASE_URL:localEnv.TOURZ_LOCAL_SUPABASE_URL}), /local service-role key/);
});

test("local seed upserts only reserved marked rows and refuses redirects or ID collisions", async () => {
  const calls = [];
  const count = await seedLocal(localEnv, async (url, options) => {
    calls.push(String(url)); assert.equal(options.redirect,"error");
    if (calls.length === 1) return Response.json([]);
    assert.equal(options.method,"POST");
    assert.match(options.headers.Prefer,/resolution=merge-duplicates/);
    const rows = JSON.parse(options.body);
    assert.ok(rows.every(isDemoEvent));
    return Response.json(rows);
  }, now);
  assert.equal(count,20); assert.equal(calls.length,2);
  let requests=0;
  await assert.rejects(seedLocal(localEnv, async ()=>{requests++; return Response.json([{id:makeDemoEvents(now)[0].id,title:"Real event",organizer:"Real organizer"}]);}, now),/collision/);
  assert.equal(requests,1);
});
