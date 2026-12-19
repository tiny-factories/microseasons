import { test } from "node:test";
import assert from "node:assert/strict";
import { seasonResolver } from "../resolver.js";

test("Feb 4 2026 resolves to kō 1 (Risshun)", () => {
  const { entry } = seasonResolver.resolveKoForDate("2026-02-04", 2026);
  assert.equal(entry.id, 1);
  assert.equal(entry.kanji, "東風解凍");
});

test("Feb 9 2026 resolves to kō 2", () => {
  const { entry } = seasonResolver.resolveKoForDate("2026-02-09", 2026);
  assert.equal(entry.id, 2);
});

test("didKoChange detects transition", () => {
  assert.equal(seasonResolver.didKoChange("2026-02-08", "2026-02-09"), true);
  assert.equal(seasonResolver.didKoChange("2026-02-04", "2026-02-06"), false);
});

test("year boundary kō 72 wraps into January", () => {
  const { entry } = seasonResolver.resolveKoForDate("2027-02-01", 2026);
  assert.ok(entry.id >= 70);
});
