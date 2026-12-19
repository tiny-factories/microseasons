import {
  buildJapanSeasonMoment,
  createImageGenerator,
  createNotifier,
  ConsoleNotifier,
  formatSeasonMomentText,
  seasonResolver,
} from "@tiny-seasons/core";
import { publishToArena } from "@tiny-seasons/arena-publisher";
import { postToBluesky } from "@tiny-seasons/bluesky-bot";

function yesterdayIso(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function runDailyWatcher() {
  const today = todayIso();
  const yesterday = yesterdayIso();
  const changed = seasonResolver.didKoChange(yesterday, today);
  const moment = await buildJapanSeasonMoment(today, { includeWeather: true });

  const result: Record<string, unknown> = {
    date: today,
    koChanged: changed,
    koId: moment.ko.id,
    kanji: moment.ko.kanji,
  };

  const notifier = createNotifier() ?? new ConsoleNotifier();

  if (changed) {
    await notifier.send(moment, "sms");
    result.notified = true;
    result.message = formatSeasonMomentText(moment);
  }

  if (changed && process.env.ARENA_ACCESS_TOKEN) {
    try {
      const imageGen = createImageGenerator();
      const media = await imageGen.generate({ moment });
      const arena = await publishToArena(moment, media);
      result.arena = arena;
    } catch (err) {
      result.arenaError = err instanceof Error ? err.message : String(err);
    }
  }

  if (process.env.BLUESKY_HANDLE && process.env.BLUESKY_APP_PASSWORD) {
    try {
      result.bluesky = await postToBluesky(moment);
    } catch (err) {
      result.blueskyError = err instanceof Error ? err.message : String(err);
    }
  }

  return result;
}
