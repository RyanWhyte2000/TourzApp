import assert from "node:assert/strict";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";
import React from "react";
import { Info } from "lucide-react";

const root = fileURLToPath(new URL("../", import.meta.url));
const jiti = createJiti(import.meta.url, { alias: { "@": root }, jsx: { runtime: "automatic" } });
const { default: ListingCard } = jiti("../app/ListingCard.tsx");
const { default: ListingDetail } = jiti("../app/ListingDetail.tsx");

const listing = { id: "test-listing", title: "Test listing", image: "", price: "$10", rating: "4.0" };
const meta = ["", "", "2 beds", "2 beds", "2 beds:1", "WiFi"].map(label => ({ label, icon: React.createElement(Info) }));

// Inspect raw JSX sibling keys, not React.Children.toArray (which rewrites keys).
function metaRows(node, rows = []) {
  if (Array.isArray(node)) node.forEach(child => metaRows(child, rows));
  else if (React.isValidElement(node)) {
    if (Array.isArray(node.props.children) && meta.some(item => item.icon === node.props.children[0])) rows.push(node);
    else metaRows(node.props.children, rows);
  }
  return rows;
}

for (const [name, render] of [
  ["listing card", entries => ListingCard({ ...listing, href: "/airbnb/test-listing", meta: entries })],
  ["listing detail", entries => ListingDetail({ category: "airbnb", item: { ...listing, meta: entries } })],
]) {
  test(`${name} gives blank and repeated icon-bearing metadata stable unique keys`, () => {
    const rows = metaRows(render(meta));
    assert.equal(rows.length, meta.length);
    const keys = rows.map(row => row.key);
    assert.ok(keys.every(key => typeof key === "string" && key.length > 0));
    assert.equal(new Set(keys).size, meta.length);
    assert.deepEqual(rows.map(row => row.props.children[1]), meta.map(item => item.label));
    assert.deepEqual(metaRows(render([...meta])).map(row => row.key), keys);
    // Moving unrelated labels does not change a metadata row's identity.
    const reordered = [meta[5], ...meta.slice(0, 5)];
    assert.deepEqual(metaRows(render(reordered)).map(row => row.key), [keys[5], ...keys.slice(0, 5)]);
  });
}
