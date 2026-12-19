import { test } from "node:test";
import assert from "node:assert/strict";
import { findCity, listCities, resolveCity } from "../cities.js";

test("lists 30 major cities (5 per continent)", () => {
  const cities = listCities();
  assert.equal(cities.length, 30);

  const counts = new Map<string, number>();
  for (const city of cities) {
    counts.set(city.continent, (counts.get(city.continent) ?? 0) + 1);
  }
  for (const count of counts.values()) {
    assert.equal(count, 5);
  }
});

test("resolves city by id, name, and alias", () => {
  assert.equal(resolveCity("tokyo").name, "Tokyo");
  assert.equal(resolveCity("São Paulo").name, "São Paulo");
  assert.equal(resolveCity("nyc").name, "New York");
  assert.equal(resolveCity("japan").name, "Tokyo");
});

test("findCity returns null for unknown", () => {
  assert.equal(findCity("portland"), null);
});
