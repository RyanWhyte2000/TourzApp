import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import vm from "node:vm";
import React from "react";
import ts from "typescript";
import { createJiti } from "jiti";

// Evaluate the actual homepage server component while stubbing unrelated child
// components. The tree retains the real link order, destination and filter props.
const require = createRequire(import.meta.url);
const jiti = createJiti(import.meta.url);
const stubs = {
  "next/link": "a",
  "./PageShell": "page-shell",
  "./JamaicaSlideshow": "jamaica-slideshow",
  "./HomeLocation": "home-location",
  "./ListingCard": "listing-card",
  "./events/NearbyEvents": "nearby-events",
  "./home.module.css": {},
};
const modules = {
  "@/lib/events/filters": jiti("../lib/events/filters.ts"),
  "@/lib/discovery/location": jiti("../lib/discovery/location.ts"),
  "@/lib/feature-flags": { categoryFeatureFlags: { airbnb: true, hotel: true, food: true, transport: true } },
  "@/lib/listings/queries": { getListings() { throw Error("Listing queries must not run in this tree test"); } },
};
const source = ts.transpileModule(readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
}).outputText;
const exports = {};
vm.runInNewContext(source, { exports, require: name => Object.hasOwn(stubs, name) ? { __esModule: true, default: stubs[name] } : modules[name] ?? require(name) });
const HomePage = exports.default;

function elements(node) {
  if (Array.isArray(node)) return Array.from(node).flatMap(elements);
  if (!React.isValidElement(node)) return [];
  return [node, ...elements(node.props.children)];
}

function content(node) {
  if (Array.isArray(node)) return Array.from(node).map(content).join("");
  if (typeof node === "string") return node;
  return React.isValidElement(node) ? content(node.props.children) : "";
}

async function getPage(search) {
  const tree = elements(await HomePage({ searchParams: Promise.resolve(search) }));
  const rail = tree.find(node => node.props["aria-label"] === "Discovery categories");
  const nearby = tree.find(node => node.props.id === "nearby");
  return { tree, links: elements(rail).filter(node => node.type === "a"), sections: elements(nearby) };
}

for (const destination of ["", "Kingston"]) {
  test(`Events Near You is the first specific homepage category and first discovery section (${destination || "all Jamaica"})`, async () => {
    const { links, sections, tree } = await getPage({ where: destination });
    assert.deepEqual(links.slice(0, 3).map(link => content(link).trim()), ["All experiences", "Events Near You", "Stays"]);
    assert.equal(links[1].props.href, destination ? "/events?where=Kingston" : "/events");
    const events = sections.filter(node => node.type === "nearby-events");
    assert.equal(events.length, 1);
    assert.equal(events[0].props.destination, destination);
    const listings = sections.filter(node => typeof node.type === "function" && node.type.name === "DiscoverySection");
    assert.equal(listings.length, 4);
    assert.ok(listings.every(node => sections.indexOf(events[0]) < sections.indexOf(node)));
    assert.equal(tree.find(node => node.type === "home-location").props.destination, destination);
  });
}

test("specific tourism category filtering is unchanged", async () => {
  const { links, sections } = await getPage({ where: "Kingston", category: "food" });
  assert.equal(links[1].props.href, "/events?where=Kingston");
  assert.equal(links.find(link => content(link).trim() === "Food & dining").props["aria-current"], "page");
  assert.equal(sections.filter(node => node.type === "nearby-events").length, 0);
  const listings = sections.filter(node => typeof node.type === "function" && node.type.name === "DiscoverySection");
  assert.deepEqual(listings.map(node => node.props.category.key), ["food"]);
});

test("homepage event date is propagated to section, location control and dedicated route", async () => {
  const { tree, sections, links } = await getPage({ where: "Kingston", date: "weekend" });
  assert.equal(sections.find(node => node.type === "nearby-events").props.date, "weekend");
  assert.equal(tree.find(node => node.type === "home-location").props.homeEventDate, "weekend");
  assert.equal(links[1].props.href, "/events?where=Kingston&date=weekend");
});
