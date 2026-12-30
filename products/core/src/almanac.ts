import type { City } from "./cities.js";
import type { SlotClimate } from "./climate.js";
import { loadBiome, loadKoCatalog, loadKoDates } from "./data.js";
import { KO_COUNT } from "./solar-terms.js";
import type { Energy, RegionCatalog, RegionSeasonEntry } from "./types.js";

/** Bump when the prompt or schema changes enough to warrant regenerating. */
export const ALMANAC_PROMPT_VERSION = 1;

const ENERGIES: Energy[] = ["rest", "build", "harvest", "turn", "wait"];

/** 72 microseasons written for one metro area. */
export interface MetroAlmanac extends RegionCatalog {
  promptVersion: number;
  generatedAt: string;
}

export interface AlmanacPrompt {
  system: string;
  user: string;
}

/** Japan's own calendar already describes Japan, so nothing is generated there. */
export function needsAlmanac(city: City): boolean {
  return city.biome !== "japan";
}

export function buildAlmanacPrompt(
  city: City,
  climate: Record<string, SlotClimate>,
  year: number,
  climateYears = 10
): AlmanacPrompt {
  const dates = loadKoDates(year);
  const biome = loadBiome(city.biome);
  const percent = (share: number) => `${Math.round(share * 100)}%`;

  const slots = loadKoCatalog()
    .map((ko) => {
      const range = dates[String(ko.id)]!;
      const c = climate[String(ko.id)];
      const weather = c
        ? `high ${c.highC}°C, low ${c.lowC}°C, wet days ${percent(c.wetDayShare)}, ` +
          `frost ${percent(c.frostDayShare)}, snow ${percent(c.snowDayShare)}`
        : "no climate record";
      return `${ko.id} | ${range.startDate.slice(5)} to ${range.endDate.slice(5)} | Japan: ${ko.english} | here: ${weather}`;
    })
    .join("\n");

  const system = `You write local microseason almanacs.

Japan's traditional calendar divides the year into 72 kō of about five days, each named for one small thing happening in nature: "East wind melts the ice", "Bush warblers start singing", "Rotten grass becomes fireflies". You write the equivalent for another place, so people who live there notice what is around them.

Each season name describes something a resident could see, hear, smell or feel during those exact dates, in that place.

- Write what happens locally, not a translation of the Japanese entry. The Japanese names show the tone and grain; they are not a source of facts. If the seasons are inverted or the year is wet and dry instead of four seasons, follow the real local year.
- Use the climate record to keep the timing honest. Do not name frost, snow or heat in a slot whose record does not support it.
- Name only species, winds, waters, crops and foods you are confident occur in that area at that time. When unsure of a species' timing, choose a broader true observation such as light, rain, soil or sky.
- Prefer common wild and street-level life over rare sightings. Do not attribute sayings, names or calendars to Indigenous or other communities.
- Neighbouring slots should read as a progression, and no subject should be repeated without a change in its state.
- Names are plain present-tense phrases of three to eight words, in sentence case, without a final period.`;

  const user = `Place: ${city.name}, ${city.country} (${city.lat}, ${city.lon})
Bioregion: ${biome?.name ?? city.biome}

The 72 slots, with typical local conditions over the last ${climateYears} years:
${slots}

Write all 72 seasons, with ids 1 to 72 in order. For each:
- name: the season name
- notice: one sentence, under 20 words, telling the reader what to look, listen or smell for today
- phenomena: one to three short phrases
- flora and fauna: up to three common names each, or an empty list
- energy: the mood of the moment, one of rest, build, harvest, turn, wait`;

  return { system, user };
}

/** JSON Schema for structured output. Counts and ranges are checked by `parseAlmanac`. */
export const ALMANAC_OUTPUT_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["seasons"],
  properties: {
    seasons: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "name", "notice", "phenomena", "flora", "fauna", "energy"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
          notice: { type: "string" },
          phenomena: { type: "array", items: { type: "string" } },
          flora: { type: "array", items: { type: "string" } },
          fauna: { type: "array", items: { type: "string" } },
          energy: { type: "string", enum: ENERGIES },
        },
      },
    },
  },
} as const;

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((v) => typeof v === "string" && v.trim() !== "");
}

/** Validate model output and turn it into an almanac. Throws if any slot is missing or malformed. */
export function parseAlmanac(
  raw: unknown,
  city: City,
  meta: { generator: string; generatedAt: string }
): MetroAlmanac {
  const list = (raw as { seasons?: unknown } | null)?.seasons;
  if (!Array.isArray(list)) throw new Error("Almanac output has no seasons list");

  const seasons: Record<string, RegionSeasonEntry> = {};
  for (const item of list as Array<Record<string, unknown>>) {
    const id = item?.id;
    if (typeof id !== "number" || !Number.isInteger(id) || id < 1 || id > KO_COUNT) {
      throw new Error(`Almanac output has an invalid season id: ${String(id)}`);
    }
    if (seasons[String(id)]) throw new Error(`Almanac output repeats season ${id}`);
    const { name, notice, phenomena, flora, fauna, energy } = item;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof notice !== "string" ||
      !notice.trim() ||
      !isStringArray(phenomena) ||
      phenomena.length === 0 ||
      !isStringArray(flora) ||
      !isStringArray(fauna) ||
      !ENERGIES.includes(energy as Energy)
    ) {
      throw new Error(`Almanac output has a malformed season ${id}`);
    }
    seasons[String(id)] = {
      name: name.trim(),
      notice: notice.trim(),
      phenomena: phenomena.slice(0, 3),
      ...(flora.length ? { flora: flora.slice(0, 3) } : {}),
      ...(fauna.length ? { fauna: fauna.slice(0, 3) } : {}),
      energy: energy as Energy,
    };
  }

  const count = Object.keys(seasons).length;
  if (count !== KO_COUNT) throw new Error(`Almanac output has ${count} of ${KO_COUNT} seasons`);

  return {
    id: city.id,
    name: city.name,
    hemisphere: Math.abs(city.lat) < 10 ? "equatorial" : city.lat < 0 ? "south" : "north",
    version: 1,
    generator: meta.generator,
    reviewed: false,
    promptVersion: ALMANAC_PROMPT_VERSION,
    generatedAt: meta.generatedAt,
    seasons,
  };
}
