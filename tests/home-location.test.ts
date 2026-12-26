import assert from "node:assert/strict";
import { test } from "node:test";
import { browseHref, destinations, discoveryHref, nearestDestination, parseDestination } from "../lib/discovery/location";

test("device location selects the closest supported city", () => {
  for (const town of destinations) assert.equal(nearestDestination(town.latitude, town.longitude), town.name);
  assert.equal(nearestDestination(18.01, -76.80), "Kingston");
  assert.equal(nearestDestination(40.7, -74), "");
  assert.equal(nearestDestination(NaN, -76.8), "");
});

test("manual locations have a safe all-island fallback", () => {
  assert.equal(parseDestination(" Kingston, Jamaica "), "Kingston");
  assert.equal(parseDestination(["Negril", "Kingston"]), "Negril");
  assert.equal(parseDestination("unknown"), "");
  assert.equal(parseDestination(undefined), "");
});

test("discovery links preserve category and destination without GPS coordinates", () => {
  assert.equal(discoveryHref("Montego Bay", "food"), "/?where=Montego+Bay&category=food#nearby");
  assert.equal(discoveryHref("", "food"), "/?category=food#nearby");
  assert.equal(discoveryHref("Kingston"), "/?where=Kingston#nearby");
  assert.equal(browseHref("/airbnb", "Ocho Rios"), "/airbnb?where=Ocho+Rios%2C+Jamaica");
  assert.equal(browseHref("/food", ""), "/food");
});
