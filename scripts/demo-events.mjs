import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { createJiti } from "jiti";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const jiti = createJiti(import.meta.url);
const { makeDemoEvents, isDemoEvent } = jiti("../lib/events/demo.ts");

// Never read deployed application credentials. Only the explicit local URL
// and dedicated local service-role key are accepted, and redirects are refused.
export function localSeedConfig(env = process.env) {
  if (env.NODE_ENV === "production") throw Error("Demo seeding is disabled in production.");
  const url = env.TOURZ_LOCAL_SUPABASE_URL;
  if (url !== "http://127.0.0.1:54321" && url !== "http://localhost:54321") {
    throw Error("Set TOURZ_LOCAL_SUPABASE_URL to http://127.0.0.1:54321 (local Supabase only).");
  }
  if (!env.TOURZ_LOCAL_SUPABASE_SERVICE_ROLE_KEY) throw Error("Set the local service-role key from supabase status.");
  return { url, key: env.TOURZ_LOCAL_SUPABASE_SERVICE_ROLE_KEY };
}

export async function seedLocal(env = process.env, request = fetch, now = new Date()) {
  const { url, key } = localSeedConfig(env);
  const rows = makeDemoEvents(now);
  const endpoint = url + "/rest/v1/tourz_events";
  const headers = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
  const lookup = new URL(endpoint);
  lookup.searchParams.set("select", "id,title,organizer");
  lookup.searchParams.set("id", "in.(" + rows.map(row => row.id).join(",") + ")");
  const before = await request(lookup, { headers, redirect: "error" });
  if (!before.ok) throw Error("Local event lookup failed; confirm local migrations and service-role key (" + before.status + ").");
  const existing = await before.json();
  if (!Array.isArray(existing) || existing.some(row => !isDemoEvent(row))) throw Error("Reserved demo ID collision; no rows were changed.");
  const response = await request(endpoint + "?on_conflict=id", {
    method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=representation" },
    redirect: "error", body: JSON.stringify(rows),
  });
  if (!response.ok) throw Error("Local demo seed failed (" + response.status + ").");
  const written = await response.json();
  if (!Array.isArray(written) || written.length !== rows.length || written.some(row => !isDemoEvent(row))) throw Error("Unexpected local seed result.");
  return written.length;
}

async function main() {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === "--preview") {
    if (process.env.NODE_ENV === "production") throw Error("Demo preview is disabled in production.");
    const child = spawn(process.execPath, [require.resolve("next/dist/bin/next"), "dev", ...args], {
      stdio: "inherit", env: { ...process.env, NODE_ENV: "development", TOURZ_DEMO_EVENTS: "1" },
    });
    child.on("error", error => { console.error(error.message); process.exitCode = 1; });
    child.on("exit", code => { process.exitCode = code ?? 1; });
  } else if (mode === "--local") {
    console.log("Seeded " + await seedLocal() + " fictional events into local Supabase only.");
  } else throw Error("Use --preview or --local explicitly.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
