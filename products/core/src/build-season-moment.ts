import { cityToPlace, resolveCity } from "./cities.js";
import { JAPAN_DEFAULT } from "./data.js";
import { localizer, detectBiome } from "./localizer.js";
import { createPhenologyEngine } from "./phenology-engine.js";
import { PlanetaryClient } from "./planetary-client.js";
import { resolveRegionSeason } from "./region-resolver.js";
import { seasonResolver } from "./resolver.js";
import type { LocationSource, ResolveOptions, SeasonMoment } from "./types.js";
import { vibeEngine } from "./vibe-engine.js";

export interface BuildSeasonMomentOptions extends ResolveOptions {
  planetary?: PlanetaryClient;
  usePhenology?: boolean;
  locationSource?: LocationSource;
}

function toIsoDate(input?: string | Date): string {
  if (!input) return new Date().toISOString().slice(0, 10);
  if (typeof input === "string") return input.slice(0, 10);
  return input.toISOString().slice(0, 10);
}

export function resolvePlace(placeName: string) {
  return cityToPlace(resolveCity(placeName));
}

export async function buildSeasonMoment(
  options: BuildSeasonMomentOptions
): Promise<SeasonMoment> {
  const date = toIsoDate(options.date);
  const lat = options.lat;
  const lon = options.lon;
  const label = options.label;
  const planetary =
    options.planetary ??
    new PlanetaryClient({
      apiKey: process.env.PLANETARY_API_KEY,
      apiBase: process.env.PLANETARY_API_BASE,
    });

  let effectiveDate = date;
  let dateOffsetDays: number | undefined;
  let historicalNote: string | undefined;

  if (options.usePhenology) {
    const phenology = createPhenologyEngine(planetary);
    const resolved = seasonResolver.resolveKoForDate(date, options.year);
    const offset = await phenology.estimateOffset(lat, lon, resolved.entry.id);
    if (offset) {
      dateOffsetDays = offset.dateOffsetDays;
      historicalNote = offset.historicalNote;
      if (offset.dateOffsetDays !== 0) {
        effectiveDate = phenology.applyOffset(date, offset.dateOffsetDays);
      }
    }
  }

  const { entry, dates } = seasonResolver.resolveKoForDate(effectiveDate, options.year);
  const biomeId = options.biome ?? detectBiome(lat, lon);
  const localized = localizer.localize(entry, lat, lon, biomeId);

  // A region-native catalog takes precedence over kō translation when one
  // exists for this biome; the kō block still reports Japan's calendar.
  const regionSeason = resolveRegionSeason(biomeId, effectiveDate, options.year);
  let region: SeasonMoment["region"];
  if (regionSeason) {
    region = {
      id: regionSeason.catalog.id,
      name: regionSeason.catalog.name,
      seasonName: regionSeason.entry.name,
      startDate: regionSeason.startDate,
      endDate: regionSeason.endDate,
      reviewed: regionSeason.catalog.reviewed,
    };
    localized.phenomena = [...regionSeason.entry.phenomena];
    if (regionSeason.entry.flora) localized.localFlora = [...regionSeason.entry.flora];
    if (regionSeason.entry.fauna) localized.localFauna = [...regionSeason.entry.fauna];
    if (regionSeason.entry.weatherCue) localized.localWeatherCue = regionSeason.entry.weatherCue;
  }

  let weather: SeasonMoment["weather"] | undefined;
  if (options.includeWeather !== false && planetary.enabled) {
    weather = await planetary.getWeatherForLocation(lat, lon);
    if (weather && historicalNote) {
      weather = { ...weather, historicalNote };
    }
  }

  const vibe = vibeEngine.generate(entry, localized, weather);

  return {
    date,
    location: { lat, lon, label },
    ko: {
      id: entry.id,
      kanji: entry.kanji,
      romaji: entry.romaji,
      english: entry.english,
      sekki: { kanji: entry.sekkiKanji, romaji: entry.sekkiRomaji },
      majorSeason: entry.majorSeason,
      startDate: dates.startDate,
      endDate: dates.endDate,
    },
    local: {
      phenomena: localized.phenomena,
      biome: localized.biome,
      dateOffsetDays,
    },
    ...(region ? { region } : {}),
    vibe,
    weather,
  };
}

export async function buildJapanSeasonMoment(
  date?: string | Date,
  options: Omit<BuildSeasonMomentOptions, "lat" | "lon"> = {}
): Promise<SeasonMoment> {
  return buildSeasonMoment({
    ...options,
    lat: JAPAN_DEFAULT.lat,
    lon: JAPAN_DEFAULT.lon,
    label: `${JAPAN_DEFAULT.name}, ${JAPAN_DEFAULT.country}`,
    biome: JAPAN_DEFAULT.biome,
    date,
  });
}

export function formatSeasonMomentText(moment: SeasonMoment): string {
  const lines = [
    moment.ko.kanji,
    moment.ko.romaji,
    moment.ko.english,
    "",
    moment.vibe.headline,
    moment.vibe.body,
  ];
  if (moment.weather) lines.push("", moment.weather.summary);
  return lines.join("\n");
}
