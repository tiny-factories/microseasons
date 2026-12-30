import { cityToPlace, resolveCity } from "./cities.js";
import { JAPAN_DEFAULT } from "./data.js";
import { localizer, detectBiome } from "./localizer.js";
import { createPhenologyEngine } from "./phenology-engine.js";
import { PlanetaryClient } from "./planetary-client.js";
import { OpenMeteoClient, WeatherChain, type WeatherProvider } from "./open-meteo.js";
import { localMajorSeason, seasonArt, seasonPalette } from "./local-season.js";
import { resolveRegionSeason, selectCatalog } from "./region-resolver.js";
import { seasonResolver } from "./resolver.js";
import type { LocationSource, RegionCatalog, ResolveOptions, SeasonMoment } from "./types.js";
import { vibeEngine } from "./vibe-engine.js";

export interface BuildSeasonMomentOptions extends ResolveOptions {
  planetary?: PlanetaryClient;
  /** Defaults to Planetary when it has a key, then Open-Meteo. */
  weatherProvider?: WeatherProvider;
  /** Metro almanac; takes precedence over the biome's region catalog. */
  almanac?: RegionCatalog;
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

  const weatherProvider =
    options.weatherProvider ?? new WeatherChain([planetary, new OpenMeteoClient()]);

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

  // A metro almanac or region-native catalog takes precedence over kō translation when one
  // exists for this biome; the kō block still reports Japan's calendar.
  const catalog = selectCatalog(biomeId, lat, options.almanac);
  const regionSeason = catalog ? resolveRegionSeason(catalog, effectiveDate, options.year) : null;
  let region: SeasonMoment["region"];
  if (regionSeason) {
    region = {
      id: regionSeason.catalog.id,
      name: regionSeason.catalog.name,
      seasonName: regionSeason.entry.name,
      ...(regionSeason.entry.notice ? { notice: regionSeason.entry.notice } : {}),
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
  if (options.includeWeather !== false && weatherProvider.enabled) {
    weather = await weatherProvider.getWeatherForLocation(lat, lon);
    if (weather && historicalNote) {
      weather = { ...weather, historicalNote };
    }
  }

  const vibe = vibeEngine.generate(entry, localized, weather, regionSeason?.entry);

  return {
    date,
    location: { lat, lon, label, source: options.locationSource },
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
      majorSeason: localMajorSeason(entry.majorSeason, lat),
    },
    palette: seasonPalette(entry.id, lat),
    art: seasonArt(entry.id, lat),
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
