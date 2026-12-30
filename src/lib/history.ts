import fs from "node:fs/promises";
import path from "node:path";
import {
  OpenMeteoClient,
  summarizeHistory,
  type City,
  type DailyClimateSeries,
  type SeasonWeather,
} from "@tiny-seasons/core";

const HISTORY_DIR = path.join(process.cwd(), "data", "history");
const DAY_MS = 86_400_000;
/** One full cycle plus the season already under way. */
const HISTORY_DAYS = 372;

type History = Record<string, SeasonWeather>;

const openMeteo = new OpenMeteoClient({
  timeoutMs: 8_000,
  fetchImpl: (input, init) => fetch(input, { ...init, next: { revalidate: 86_400 } }),
});

async function readCommitted(metroId: string): Promise<History> {
  try {
    return JSON.parse(await fs.readFile(path.join(HISTORY_DIR, `${metroId}.json`), "utf8")) as History;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

async function fetchSeries(city: City, date: string): Promise<DailyClimateSeries> {
  const end = new Date(`${date}T00:00:00Z`);
  const iso = (daysAgo: number) =>
    new Date(end.getTime() - daysAgo * DAY_MS).toISOString().slice(0, 10);
  // The archive runs a day or so behind.
  return openMeteo.getDailyHistory(city.lat, city.lon, iso(HISTORY_DAYS), iso(2));
}

/**
 * Observed weather for the year up to `date`. Pre-populated metros are read
 * from disk; anything else is fetched and cached for a day. Never throws:
 * the year is still worth showing without weather.
 */
export async function getYearHistory(city: City, date: string): Promise<History> {
  const committed = await readCommitted(city.id);
  const newest = Object.keys(committed).sort().at(-1);
  const isRecent = newest != null && Date.parse(date) - Date.parse(newest) < 14 * DAY_MS;
  if (isRecent) return committed;
  try {
    return { ...committed, ...summarizeHistory(await fetchSeries(city, date)) };
  } catch (error) {
    console.error(`Weather history unavailable for ${city.id}:`, error);
    return committed;
  }
}
