import { test } from "node:test";
import assert from "node:assert/strict";
import { computeKoDates } from "../solar-terms.js";
import { seasonResolver } from "../resolver.js";
import { buildSeasonMoment } from "../build-season-moment.js";

// Sekki start dates in JST (NAOJ). Equinox/solstice instants for 2026:
// Mar 20 14:46 UTC, Jun 21 08:24 UTC, Sep 23 00:05 UTC, Dec 21 20:50 UTC.
const SEKKI_2026: Array<[koId: number, jstDate: string]> = [
  [1, "2026-02-04"], // Risshun
  [10, "2026-03-20"], // Shunbun (23:46 JST — close to midnight)
  [28, "2026-06-21"], // Geshi
  [46, "2026-09-23"], // Shūbun
  [64, "2026-12-22"], // Tōji (05:50 JST on the 22nd, 21st in UTC)
];

test("kō start dates match NAOJ sekki dates for 2026", () => {
  const dates = computeKoDates(2026);
  for (const [id, expected] of SEKKI_2026) {
    assert.equal(dates[String(id)]!.startDate, expected, `kō ${id}`);
  }
});

test("cycle is contiguous: 72 kō with no gaps or overlaps", () => {
  for (const year of [2025, 2026, 2027, 2040]) {
    const dates = computeKoDates(year);
    assert.equal(Object.keys(dates).length, 72);
    for (let id = 1; id < 72; id++) {
      const end = new Date(dates[String(id)]!.endDate);
      const nextStart = new Date(dates[String(id + 1)]!.startDate);
      assert.equal(nextStart.getTime() - end.getTime(), 86_400_000, `${year} kō ${id}`);
    }
    assert.equal(
      new Date(computeKoDates(year + 1)["1"]!.startDate).getTime() -
        new Date(dates["72"]!.endDate).getTime(),
      86_400_000
    );
  }
});

test("resolves dates outside the 2026 cycle (regression)", () => {
  for (const date of ["2025-06-01", "2026-01-15", "2027-02-10", "2030-12-31", "2035-02-03"]) {
    assert.doesNotThrow(() => seasonResolver.resolveKoForDate(date), date);
  }
  assert.equal(seasonResolver.resolveKoIdForDate("2026-01-15"), 69);
  assert.equal(seasonResolver.resolveKoIdForDate("2027-02-10"), 2);
});

test("every day for 20 years resolves to exactly one kō", () => {
  const start = Date.UTC(2020, 0, 1);
  const end = Date.UTC(2040, 0, 1);
  let prev = seasonResolver.resolveKoIdForDate("2019-12-31");
  for (let t = start; t < end; t += 86_400_000) {
    const id = seasonResolver.resolveKoIdForDate(new Date(t));
    assert.ok(id === prev || id === (prev % 72) + 1, `${new Date(t).toISOString()} jumped ${prev}→${id}`);
    prev = id;
  }
});

test("buildSeasonMoment includes region for biomes with a region catalog", async () => {
  const portland = await buildSeasonMoment({
    lat: 45.52,
    lon: -122.68,
    date: "2026-12-18",
    includeWeather: false,
  });
  assert.equal(portland.region?.id, "pacific_nw");
  assert.ok(portland.region?.seasonName);
  assert.equal(portland.region?.reviewed, false);

  const tokyo = await buildSeasonMoment({
    lat: 35.68,
    lon: 139.65,
    date: "2026-12-18",
    includeWeather: false,
  });
  assert.equal(tokyo.region, undefined);
});
