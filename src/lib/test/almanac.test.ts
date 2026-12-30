import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { OpenMeteoClient, resolveCity, type MetroAlmanac } from "@tiny-seasons/core";
import { createAlmanacGenerator } from "../almanac/generate.ts";
import { AlmanacService } from "../almanac/service.ts";
import { FileAlmanacStore, type AlmanacStore } from "../almanac/store.ts";

const portland = resolveCity("portland");

function modelOutput(count = 72) {
  return {
    seasons: Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      name: `Season ${i + 1}`,
      notice: "Look up.",
      phenomena: ["rain"],
      flora: [],
      fauna: ["crow"],
      energy: "rest",
    })),
  };
}

const climate = new OpenMeteoClient({
  fetchImpl: async () =>
    Response.json({
      daily: {
        time: ["2025-01-10", "2025-07-10"],
        temperature_2m_max: [7, 28],
        temperature_2m_min: [-1, 14],
        precipitation_sum: [5, 0],
        snowfall_sum: [0, 0],
      },
    }),
});

function memoryStore(): AlmanacStore {
  const items = new Map<string, MetroAlmanac>();
  return {
    get: async (id) => items.get(id) ?? null,
    set: async (almanac) => void items.set(almanac.id, almanac),
  };
}

test("generator grounds the prompt in climate and returns a full almanac", async () => {
  let prompt = "";
  const generate = createAlmanacGenerator({
    climate,
    now: () => new Date("2026-12-24T00:00:00Z"),
    complete: async ({ user }) => {
      prompt = user;
      return { json: modelOutput(), model: "test-model" };
    },
  });
  const almanac = await generate(portland);
  assert.equal(Object.keys(almanac.seasons).length, 72);
  assert.equal(almanac.generator, "test-model");
  assert.equal(almanac.reviewed, false);
  assert.match(prompt, /Portland, United States/);
  assert.match(prompt, /high 7°C, low -1°C, wet days 100%, frost 100%/);
});

test("incomplete model output is rejected", async () => {
  const generate = createAlmanacGenerator({
    climate,
    complete: async () => ({ json: modelOutput(71), model: "test-model" }),
  });
  await assert.rejects(generate(portland), /71 of 72/);
});

test("first lookup generates once, later lookups are cached", async () => {
  let calls = 0;
  const complete = async () => {
    calls += 1;
    return { json: modelOutput(), model: "test-model" };
  };
  const service = new AlmanacService({
    store: memoryStore(),
    generate: createAlmanacGenerator({ climate, complete }),
    canGenerate: () => true,
  });
  const background: Promise<void>[] = [];
  const run = (work: Promise<void>) => void background.push(work);

  const [a, b] = await Promise.all([service.lookup(portland, run), service.lookup(portland, run)]);
  assert.deepEqual([a.status, b.status], ["generating", "generating"]);
  await Promise.all(background);
  const cached = await service.lookup(portland, run);
  assert.equal(cached.status, "ready");
  assert.equal(cached.almanac?.seasons["1"]?.name, "Season 1");
  assert.equal(calls, 1);
});

test("a failed generation cools down, then retries", async (t) => {
  t.mock.method(console, "error", () => {});
  let calls = 0;
  let now = 0;
  const service = new AlmanacService({
    store: memoryStore(),
    generate: async () => {
      calls += 1;
      throw new Error("boom");
    },
    canGenerate: () => true,
    now: () => now,
  });
  const lookup = async () => {
    let work: Promise<void> | undefined;
    const { status } = await service.lookup(portland, (w) => (work = w));
    await work;
    return status;
  };
  assert.equal(await lookup(), "generating");
  assert.equal(await lookup(), "unavailable");
  now += 11 * 60_000;
  assert.equal(await lookup(), "generating");
  assert.equal(calls, 2);
});

test("nothing is generated when switched off, or for Japan", async () => {
  const service = new AlmanacService({
    store: memoryStore(),
    generate: async () => assert.fail("should not generate"),
    canGenerate: () => false,
  });
  const run = () => assert.fail("should not run in background");
  assert.equal((await service.lookup(portland, run)).status, "unavailable");
  assert.equal((await service.lookup(resolveCity("osaka"), run)).status, "canonical");
});

test("file store round-trips and refuses path traversal", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "almanac-"));
  t.after(() => fs.rm(dir, { recursive: true }));
  const store = new FileAlmanacStore(dir);
  assert.equal(await store.get("portland"), null);
  const generate = createAlmanacGenerator({
    climate,
    complete: async () => ({ json: modelOutput(), model: "test-model" }),
  });
  await store.set(await generate(portland));
  assert.equal((await store.get("portland"))?.name, "Portland");
  await assert.rejects(store.get("../secrets"), /Invalid metro id/);
});
