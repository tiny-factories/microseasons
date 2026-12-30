import { test } from "node:test";
import assert from "node:assert/strict";
import { loadBiome } from "../data.js";
import { findCity, listCities, resolveCity } from "../cities.js";

test("covers every continent with unique, valid metros", () => {
  const cities = listCities();
  assert.ok(cities.length >= 150);
  assert.equal(new Set(cities.map((c) => c.id)).size, cities.length);
  for (const city of cities) {
    assert.ok(Math.abs(city.lat) <= 90 && Math.abs(city.lon) <= 180, city.id);
    assert.ok(loadBiome(city.biome), `${city.id} has unknown biome ${city.biome}`);
  }

  const counts = new Map<string, number>();
  for (const city of cities) {
    counts.set(city.continent, (counts.get(city.continent) ?? 0) + 1);
  }
  assert.equal(counts.size, 6);
  for (const count of counts.values()) assert.ok(count >= 5);
});

test("resolves city by id, name, and alias", () => {
  assert.equal(resolveCity("tokyo").name, "Tokyo");
  assert.equal(resolveCity("São Paulo").name, "São Paulo");
  assert.equal(resolveCity("nyc").name, "New York");
  assert.equal(resolveCity("japan").name, "Tokyo");
  assert.equal(resolveCity("Portland, United States").id, "portland");
  assert.equal(findCity("Portland, Maine"), null);
});

test("findCity returns null for unknown", () => {
  assert.equal(findCity("atlantis"), null);
});
