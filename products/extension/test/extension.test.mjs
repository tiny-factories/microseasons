import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { manifestFor } from "../scripts/build.mjs";

const items = new Map();
globalThis.localStorage = {
  getItem: (k) => items.get(k) ?? null,
  setItem: (k, v) => void items.set(k, String(v)),
};
const { describePast, fetchGlance, fetchYear, formatTemp, glanceUrl, localDate, readCache } = await import("../src/season.js");
const { go, toAddress } = await import("../src/search.js");

beforeEach(() => items.clear());

test("addresses navigate, everything else searches", () => {
  assert.equal(toAddress("example.com/path"), "https://example.com/path");
  assert.equal(toAddress("https://example.com"), "https://example.com");
  assert.equal(toAddress("localhost:3000"), "http://localhost:3000");
  for (const text of ["cherry blossom", "what is example.com", "rain", "3.14", "javascript:alert(1)"]) {
    assert.equal(toAddress(text), null, text);
  }
});

test("search uses the browser's default engine, or the chosen one in Safari", (t) => {
  const visited = [];
  const queries = [];
  globalThis.location = { assign: (url) => visited.push(url) };
  t.after(() => delete globalThis.chrome);
  go("first frost & snow");
  globalThis.chrome = { search: { query: (q) => queries.push(q) } };
  go(" first frost ");
  assert.deepEqual(visited, ["https://duckduckgo.com/?q=first%20frost%20%26%20snow"]);
  assert.deepEqual(queries, [{ text: "first frost", disposition: "CURRENT_TAB" }]);
});

test("requests carry the user's date and only the chosen place", () => {
  assert.equal(localDate(new Date(2026, 0, 5, 23, 59)), "2026-01-05");
  assert.equal(
    glanceUrl({ name: "São Paulo" }, "2026-01-05", "https://x.test"),
    "https://x.test/api/v1/widget?date=2026-01-05&place=S%C3%A3o+Paulo"
  );
  assert.equal(glanceUrl(null, "2026-01-05", "https://x.test"), "https://x.test/api/v1/widget?date=2026-01-05");
});

test("cache is per place, expires, and stays stale while generating", async (t) => {
  const now = new Date(2026, 0, 5, 12, 0);
  const later = (minutes) => new Date(now.getTime() + minutes * 60_000);
  let data = { almanacStatus: "ready" };
  t.mock.method(globalThis, "fetch", async () => Response.json(data));
  await fetchGlance({ name: "Portland" }, now);
  assert.equal(readCache({ name: "Portland" }, later(5)).fresh, true);
  assert.equal(readCache({ name: "Portland" }, later(20)).fresh, false);
  assert.equal(readCache({ name: "Seattle" }, later(5)), null);
  data = { almanacStatus: "generating" };
  await fetchGlance({ name: "Portland" }, now);
  assert.equal(readCache({ name: "Portland" }, later(1)).fresh, false);
});

test("temperature follows the locale", () => {
  assert.equal(formatTemp(7, "en-US"), "45°F");
  assert.equal(formatTemp(7, "en-GB"), "7°C");
});

test("each browser gets a valid manifest whose files exist", () => {
  const root = new URL("../", import.meta.url);
  const base = JSON.parse(fs.readFileSync(new URL("manifest.json", root), "utf8"));
  assert.ok(manifestFor("firefox", base).browser_specific_settings.gecko.id);
  assert.equal(manifestFor("safari", base).permissions, undefined);
  assert.deepEqual(manifestFor("chrome", base).permissions, ["search"]);
  for (const file of [
    ...Object.values(base.icons),
    base.action.default_popup,
    base.chrome_url_overrides.newtab,
  ]) {
    assert.ok(fs.existsSync(new URL(`src/${file}`, root)), file);
  }
});

test("the year is fetched once a day per metro, and past weather reads plainly", async (t) => {
  const fetched = t.mock.method(globalThis, "fetch", async () => Response.json({ seasons: [{ id: 1 }] }));
  const morning = new Date(2026, 0, 5, 8);
  await fetchYear("portland", "ready", morning);
  assert.deepEqual(await fetchYear("portland", "ready", new Date(2026, 0, 5, 20)), [{ id: 1 }]);
  assert.equal(fetched.mock.callCount(), 1);
  await fetchYear("portland", "ready", new Date(2026, 0, 6));
  assert.equal(fetched.mock.callCount(), 2);

  const weather = { highC: 7, lowC: 1, wetDays: 3, snowDays: 0, days: 5 };
  assert.equal(describePast(weather, "en-US"), "Highs near 45°F, rain on 3 of 5 days");
  assert.equal(describePast({ ...weather, wetDays: 0 }, "en-GB"), "Highs near 7°C, dry");
  assert.equal(describePast(null), "");
});
