/** Refresh the committed year of weather: npm run history -- [<metro-id>...] (default: the 50 largest) */
import fs from "node:fs";
import { OpenMeteoClient, resolveCity, summarizeHistory } from "@tiny-seasons/core";

const DAY_MS = 86_400_000;
/** Open-Meteo's free tier counts a year of daily data as many calls. */
const PAUSE_MS = 4_000;
const RATE_LIMIT_WAIT_MS = 61_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);

const requested = process.argv.slice(2);
const ids: string[] = requested.length
  ? requested
  : JSON.parse(fs.readFileSync("schema/cities/largest.json", "utf8")).metros;
const client = new OpenMeteoClient({ timeoutMs: 20_000 });

async function fetchYear(lat: number, lon: number) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await client.getDailyHistory(lat, lon, daysAgo(372), daysAgo(2));
    } catch (error) {
      if (attempt === 5 || !String(error).includes("429")) throw error;
      await sleep(RATE_LIMIT_WAIT_MS);
    }
  }
}

for (const [index, city] of ids.map(resolveCity).entries()) {
  if (index) await sleep(PAUSE_MS);
  const seasons = Object.entries(summarizeHistory(await fetchYear(city.lat, city.lon)));
  const lines = seasons.map(([start, weather]) => `  ${JSON.stringify(start)}: ${JSON.stringify(weather)}`);
  fs.writeFileSync(`data/history/${city.id}.json`, `{\n${lines.join(",\n")}\n}\n`);
  console.log(`${city.name}: ${seasons.length} seasons`);
}
