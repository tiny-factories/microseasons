/** Pre-generate metro almanacs: npm run almanac -- [--force] [--prompt] <metro-id>... */
import {
  buildAlmanacPrompt,
  needsAlmanac,
  OpenMeteoClient,
  resolveCity,
  summarizeClimate,
} from "@tiny-seasons/core";
import { createAlmanacGenerator } from "../src/lib/almanac/generate.ts";
import { FileAlmanacStore } from "../src/lib/almanac/store.ts";

const args = process.argv.slice(2);
const force = args.includes("--force");
const promptOnly = args.includes("--prompt");
const metros = args.filter((a) => !a.startsWith("--")).map(resolveCity);
if (!metros.length) {
  console.error("Usage: npm run almanac -- [--force] [--prompt] <metro-id>...");
  process.exit(1);
}

const store = new FileAlmanacStore("data/almanacs");
const generate = createAlmanacGenerator();

for (const city of metros) {
  if (promptOnly) {
    const year = new Date().getUTCFullYear();
    const history = await new OpenMeteoClient().getDailyHistory(
      city.lat,
      city.lon,
      `${year - 10}-01-01`,
      `${year - 1}-12-31`
    );
    const { system, user } = buildAlmanacPrompt(city, summarizeClimate(history), year);
    console.log(`${system}\n\n---\n\n${user}`);
  } else if (!needsAlmanac(city)) {
    console.log(`${city.name}: uses Japan's own calendar, skipped`);
  } else if (!force && (await store.get(city.id))) {
    console.log(`${city.name}: already generated, skipped (--force to replace)`);
  } else {
    console.log(`${city.name}: generating…`);
    const almanac = await generate(city);
    await store.set(almanac);
    console.log(`${city.name}: saved 72 seasons from ${almanac.generator}`);
  }
}
