import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSeasonMoment } from "../build-season-moment.js";
import { buildSeasonCalendar, cycleYearOf } from "../calendar.js";
import { resolveCity } from "../cities.js";
import { summarizeClimate, summarizeHistory } from "../climate.js";
import { localMajorSeason, seasonPalette } from "../local-season.js";
import { buildYear } from "../year.js";
import { nearestMetro } from "../metro.js";
import { OpenMeteoClient, WeatherChain } from "../open-meteo.js";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

test("locations snap to the nearest metro", () => {
  assert.equal(nearestMetro(45.63, -122.67).city.id, "portland"); // Vancouver, WA
  assert.equal(nearestMetro(37.8, -122.27).city.id, "san-francisco"); // Oakland
  assert.equal(nearestMetro(-18.1, 179.9).city.id, "suva");
  assert.equal(nearestMetro(-18.1, -179.9).city.id, "suva"); // across the date line
  const midPacific = nearestMetro(0, -140);
  assert.equal(midPacific.approximate, true);
  assert.equal(nearestMetro(45.5, -122.6).approximate, false);
});

test("seasons invert south of the tropics and are null within them", () => {
  assert.equal(localMajorSeason("winter", 45), "winter");
  assert.equal(localMajorSeason("winter", -34), "summer");
  assert.equal(localMajorSeason("spring", -34), "autumn");
  assert.equal(localMajorSeason("winter", 1.3), null);
});

test("every palette is readable (WCAG AA) in both schemes and hemispheres", () => {
  for (const lat of [45, -34]) {
    for (let id = 1; id <= 72; id++) {
      for (const swatch of Object.values(seasonPalette(id, lat))) {
        assert.ok(contrast(swatch.bg, swatch.ink) >= 7, `ink ${id}`);
        assert.ok(contrast(swatch.bg, swatch.accent) >= 4.5, `accent ${id}`);
      }
    }
  }
});

test("a southern city never gets a northern region catalog", async () => {
  const perth = await buildSeasonMoment({
    lat: -31.95,
    lon: 115.86,
    biome: "mediterranean",
    date: "2026-12-24",
    includeWeather: false,
  });
  assert.equal(perth.region, undefined);
  assert.equal(perth.local.majorSeason, "summer");
});

test("climate history is averaged per kō slot, skipping gaps", () => {
  const slots = summarizeClimate({
    dates: ["2025-02-04", "2025-02-05", "2025-02-06"],
    highC: [4, 6, null],
    lowC: [-2, 2, 1],
    precipMm: [0, 3, 9],
    snowCm: [1, 0, 0],
  });
  assert.deepEqual(slots, {
    "1": { highC: 5, lowC: 0, wetDayShare: 0.5, frostDayShare: 0.5, snowDayShare: 0.5 },
  });
});

test("weather falls through to the next provider, and failures are not fatal", async () => {
  const down = new OpenMeteoClient({ fetchImpl: async () => new Response("", { status: 503 }) });
  const up = new OpenMeteoClient({
    fetchImpl: async () =>
      Response.json({ current: { temperature_2m: 7.2, precipitation: 0.4, weather_code: 61 } }),
  });
  const weather = await new WeatherChain([down, up]).getWeatherForLocation(45.5, -122.6);
  assert.equal(weather?.summary, "Rain, 7°C");
  assert.equal(await new WeatherChain([down]).getWeatherForLocation(45.5, -122.6), undefined);
});

test("cycle year turns over at Risshun, not New Year", () => {
  assert.equal(cycleYearOf("2027-01-15"), 2026);
  assert.equal(cycleYearOf("2027-02-10"), 2027);
});

test("calendar feed has every season as a well-formed all-day event", () => {
  const ics = buildSeasonCalendar(resolveCity("tokyo"), [2026]);
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 72);
  // End dates are exclusive: kō 1 covers Feb 4–8.
  assert.match(ics, /DTSTART;VALUE=DATE:20260204\r\nDTEND;VALUE=DATE:20260209\r\nSUMMARY:East wind melts the ice/);
  for (const line of ics.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
});

test("geocoding honors qualifiers and state codes, and never guesses past them", async () => {
  const results = [
    { name: "Vancouver", admin1: "British Columbia", country: "Canada", country_code: "CA", latitude: 49.2, longitude: -123.1 },
    { name: "Vancouver", admin1: "Washington", country: "United States", country_code: "US", latitude: 45.6, longitude: -122.7 },
  ];
  const client = new OpenMeteoClient({ fetchImpl: async () => Response.json({ results }) });
  assert.equal((await client.geocode("Vancouver"))?.lat, 49.2);
  assert.equal((await client.geocode("Vancouver, WA"))?.lat, 45.6);
  assert.equal((await client.geocode("Vancouver, Washington, USA"))?.lat, 45.6);
  assert.equal(await client.geocode("Vancouver, France"), null);
});

test("the year view is the 72 most recent occurrences, matched with their weather", () => {
  const history = summarizeHistory({
    dates: ["2026-01-05", "2026-01-06", "2026-12-22"],
    highC: [10, 12, 5],
    lowC: [2, 4, 1],
    precipMm: [3, 0, 0],
    snowCm: [0, 0, 0],
  });
  const year = buildYear({ lat: 45.5, biome: "pacific_nw", date: "2026-12-24", history });
  assert.equal(year.length, 72);
  assert.equal(year[63]!.startDate, "2026-12-22"); // now
  assert.equal(year[66]!.startDate, "2026-01-05"); // not yet reached this winter, so last January's
  assert.deepEqual(year[66]!.weather, { highC: 11, lowC: 3, wetDays: 1, snowDays: 0, days: 2 });
  assert.equal(year[0]!.weather, null);
  assert.equal(year[63]!.name, "Licorice ferns green the wet cliffs");
  assert.ok(year.every((s) => s.startDate <= "2026-12-24" && s.startDate > "2025-12-24"));
});
