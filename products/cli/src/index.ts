#!/usr/bin/env node
import fs from "fs/promises";
import os from "os";
import path from "path";
import {
  buildSeasonMoment,
  CONTINENT_LABELS,
  createImageGenerator,
  formatSeasonMomentText,
  listCitiesByContinent,
  resolvePlace,
  seasonResolver,
} from "@tiny-seasons/core";
import { publishToArena } from "@tiny-seasons/arena-publisher";

const CONFIG_DIR = path.join(os.homedir(), ".config", "tiny-seasons");
const CONFIG_PATH = path.join(CONFIG_DIR, "config.json");

interface CliConfig {
  apiBaseUrl?: string;
  defaultLat?: number;
  defaultLon?: number;
  defaultPlace?: string;
}

function parseArgs(argv: string[]) {
  const command: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("--")) {
      command.push(token);
      continue;
    }
    const key = token.slice(2);
    const next = argv[i + 1];
    if (!next || next.startsWith("--")) {
      flags[key] = true;
      continue;
    }
    flags[key] = next;
    i += 1;
  }
  return { command, flags };
}

async function loadConfig(): Promise<CliConfig> {
  try {
    const raw = await fs.readFile(CONFIG_PATH, "utf8");
    return JSON.parse(raw) as CliConfig;
  } catch {
    return {};
  }
}

async function saveConfig(config: CliConfig): Promise<void> {
  await fs.mkdir(CONFIG_DIR, { recursive: true, mode: 0o700 });
  await fs.writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), { mode: 0o600 });
}

async function resolveLocation(flags: Record<string, string | boolean>, config: CliConfig) {
  if (flags.place && typeof flags.place === "string") {
    return resolvePlace(flags.place);
  }
  if (flags.lat != null && flags.lon != null) {
    return {
      lat: Number(flags.lat),
      lon: Number(flags.lon),
      label: typeof flags.label === "string" ? flags.label : undefined,
    };
  }
  if (config.defaultPlace) {
    return resolvePlace(config.defaultPlace);
  }
  if (config.defaultLat != null && config.defaultLon != null) {
    return { lat: config.defaultLat, lon: config.defaultLon };
  }
  return resolvePlace("tokyo");
}

async function cmdToday(flags: Record<string, string | boolean>, config: CliConfig) {
  const loc = await resolveLocation(flags, config);
  const date = typeof flags.date === "string" ? flags.date : undefined;
  const phenology = flags.phenology === true;
  const noWeather = flags.weather === false;

  const moment = await buildSeasonMoment({
    lat: loc.lat,
    lon: loc.lon,
    label: loc.label,
    biome: "biome" in loc ? loc.biome : undefined,
    date,
    includeWeather: !noWeather,
    usePhenology: phenology,
  });

  if (flags.json === true) {
    console.log(JSON.stringify(moment, null, 2));
    return;
  }

  console.log(formatSeasonMomentText(moment));
  console.log("");
  console.log(`Kō ${moment.ko.id}/72 · ${moment.ko.startDate} – ${moment.ko.endDate}`);
  if (moment.local.biome) console.log(`Biome: ${moment.local.biome}`);
}

async function cmdDiff(flags: Record<string, string | boolean>) {
  const d = new Date();
  const today = typeof flags.date === "string" ? flags.date : d.toISOString().slice(0, 10);
  const yesterdayDate = new Date(`${today}T12:00:00Z`);
  yesterdayDate.setUTCDate(yesterdayDate.getUTCDate() - 1);
  const yesterday = yesterdayDate.toISOString().slice(0, 10);

  const changed = seasonResolver.didKoChange(yesterday, today);
  if (flags.json === true) {
    console.log(JSON.stringify({ yesterday, today, changed }, null, 2));
    return;
  }

  const yKo = seasonResolver.resolveKoForDate(yesterday);
  const tKo = seasonResolver.resolveKoForDate(today);
  console.log(`Yesterday (${yesterday}): ${yKo.entry.kanji} — ${yKo.entry.romaji}`);
  console.log(`Today (${today}): ${tKo.entry.kanji} — ${tKo.entry.romaji}`);
  console.log(changed ? "\n✦ Kō changed!" : "\nSame kō as yesterday.");
}

async function cmdArenaPush(flags: Record<string, string | boolean>, config: CliConfig) {
  const loc = await resolveLocation(flags, config);
  const moment = await buildSeasonMoment({
    lat: loc.lat,
    lon: loc.lon,
    label: loc.label,
    biome: "biome" in loc ? loc.biome : undefined,
    includeWeather: true,
  });
  const imageGen = createImageGenerator();
  const media = await imageGen.generate({ moment });
  const channel =
    typeof flags.channel === "string"
      ? flags.channel
      : process.env.ARENA_CHANNEL_SLUG ?? "tiny-seasons";
  const result = await publishToArena(moment, { ...media, channelSlug: channel });
  console.log(JSON.stringify(result, null, 2));
}

async function cmdConfig(sub: string[], flags: Record<string, string | boolean>) {
  if (sub[0] === "set" && sub[1]) {
    const config = await loadConfig();
    if (sub[1] === "place" && typeof flags.value === "string") {
      config.defaultPlace = flags.value;
    } else if (sub[1] === "api" && typeof flags.value === "string") {
      config.apiBaseUrl = flags.value;
    }
    await saveConfig(config);
    console.log("Config saved to", CONFIG_PATH);
    return;
  }
  const config = await loadConfig();
  console.log(JSON.stringify(config, null, 2));
  console.log("\nConfig path:", CONFIG_PATH);
}

async function cmdPlaces(flags: Record<string, string | boolean>) {
  const byContinent = listCitiesByContinent();

  if (flags.json === true) {
    console.log(JSON.stringify(byContinent, null, 2));
    return;
  }

  for (const continent of Object.keys(CONTINENT_LABELS) as Array<keyof typeof CONTINENT_LABELS>) {
    console.log(`\n${CONTINENT_LABELS[continent]}`);
    for (const city of byContinent[continent]) {
      console.log(`  ${city.id.padEnd(16)} ${city.name}, ${city.country}`);
    }
  }
  console.log("\nUse: ts today --place <id>  (e.g. ts today --place lagos)");
}

function printHelp() {
  console.log(`Tiny Seasons CLI (ts)

Commands:
  today [--place ID] [--lat N --lon N] [--date YYYY-MM-DD] [--json] [--phenology] [--weather false]
  places [--json]                    List 30 major cities (5 per continent)
  diff  [--date YYYY-MM-DD] [--json]
  arena push [--channel SLUG]
  config [set place|api --value X]

Examples:
  ts today --place sydney
  ts today --place "new york"
  ts config set place --value paris

Config: ~/.config/tiny-seasons/config.json
`);
}

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  const config = await loadConfig();

  if (command.length === 0 || command[0] === "help" || flags.help === true) {
    printHelp();
    return;
  }

  switch (command[0]) {
    case "today":
      await cmdToday(flags, config);
      break;
    case "places":
      await cmdPlaces(flags);
      break;
    case "diff":
      await cmdDiff(flags);
      break;
    case "arena":
      if (command[1] === "push") await cmdArenaPush(flags, config);
      else printHelp();
      break;
    case "config":
      await cmdConfig(command.slice(1), flags);
      break;
    default:
      printHelp();
      process.exit(1);
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
