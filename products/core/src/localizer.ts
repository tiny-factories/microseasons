import { listBiomeIds, loadBiome } from "./data.js";
import type { BiomeMapping, KoCatalogEntry } from "./types.js";

export function detectBiome(lat: number, lon: number): string {
  for (const id of listBiomeIds()) {
    const biome = loadBiome(id);
    if (!biome) continue;
    const { bounds } = biome;
    if (
      lat >= bounds.minLat &&
      lat <= bounds.maxLat &&
      lon >= bounds.minLon &&
      lon <= bounds.maxLon
    ) {
      return id;
    }
  }

  // Rough fallback by latitude/longitude band
  if (lat >= 30 && lat <= 46 && lon >= 129 && lon <= 146) return "japan";
  if (lat >= 42 && lat <= 50 && lon >= -125 && lon <= -116) return "pacific_nw";
  if (lat >= 38 && lat <= 46 && lon >= -80 && lon <= -70) return "northeast_us";
  if (lat >= 35 && lat <= 45 && lon >= -5 && lon <= 20) return "mediterranean";
  if (lat >= 8 && lat <= 35 && lon >= 68 && lon <= 92) return "south_asia";
  if (lat >= -40 && lat <= -10 && lon >= 140 && lon <= 180) return "oceania";
  if (lat >= -40 && lat <= -15 && lon >= -65 && lon <= -40) return "southern_cone";
  return "northwest_europe";
}

export interface LocalizedKo {
  phenomena: string[];
  biome: string;
  localFlora?: string[];
  localFauna?: string[];
  localWeatherCue?: string;
}

export class Localizer {
  localize(ko: KoCatalogEntry, lat: number, lon: number, biomeOverride?: string): LocalizedKo {
    const biomeId = biomeOverride ?? detectBiome(lat, lon);
    const biome = loadBiome(biomeId);

    if (!biome) {
      return { phenomena: [...ko.phenomena], biome: biomeId };
    }

    const mapping = biome.ko[String(ko.id)];
    if (!mapping) {
      return { phenomena: [...ko.phenomena], biome: biomeId };
    }

    return {
      phenomena: mapping.phenomena.length ? mapping.phenomena : [...ko.phenomena],
      biome: biomeId,
      localFlora: mapping.localFlora,
      localFauna: mapping.localFauna,
      localWeatherCue: mapping.localWeatherCue,
    };
  }
}

export const localizer = new Localizer();

export type { BiomeMapping };
