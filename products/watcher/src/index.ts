#!/usr/bin/env node
/**
 * Standalone Japan microseason watcher — run via cron or manually.
 * Usage: node dist/index.js
 */
import {
  buildJapanSeasonMoment,
  createImageGenerator,
  createNotifier,
  ConsoleNotifier,
  formatSeasonMomentText,
  seasonResolver,
} from "@tiny-seasons/core";
import { publishToArena } from "@tiny-seasons/arena-publisher";

function yesterdayIso(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = yesterdayIso();
  const changed = seasonResolver.didKoChange(yesterday, today);
  const moment = await buildJapanSeasonMoment(today, { includeWeather: true });

  console.log(`Kō ${moment.ko.id}/72: ${moment.ko.kanji} (${moment.ko.romaji})`);
  console.log(formatSeasonMomentText(moment));

  if (changed) {
    console.log("\n✦ Kō changed since yesterday — notifying");
    const notifier = createNotifier() ?? new ConsoleNotifier();
    await notifier.send(moment, "sms");

    if (process.env.ARENA_ACCESS_TOKEN) {
      const imageGen = createImageGenerator();
      const media = await imageGen.generate({ moment });
      const arena = await publishToArena(moment, media);
      console.log("Are.na block:", arena.blockId);
    }
  } else {
    console.log("\nSame kō as yesterday — no notification.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
