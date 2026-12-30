import { loadKoDates, loadRegionCatalog } from "./data.js";
import type { RegionCatalog, RegionSeasonEntry } from "./types.js";

function toIsoDate(input: string | Date): string {
  if (typeof input === "string") return input.slice(0, 10);
  return input.toISOString().slice(0, 10);
}

function shiftDate(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export interface ResolvedRegionSeason {
  koId: number;
  entry: RegionSeasonEntry;
  catalog: RegionCatalog;
  startDate: string;
  endDate: string;
}

interface Window {
  koId: number;
  startDate: string;
  endDate: string;
}

function windowsForYear(catalog: RegionCatalog, year: number): Window[] {
  const dates = loadKoDates(year);
  const windows: Window[] = [];
  for (const [key, entry] of Object.entries(catalog.seasons)) {
    const base = dates[key];
    if (!base) continue;
    const offset = entry.dateOffsetDays ?? 0;
    windows.push({
      koId: Number(key),
      startDate: shiftDate(base.startDate, offset),
      endDate: shiftDate(base.endDate, offset),
    });
  }
  return windows;
}

/**
 * The catalog that describes a place: its metro almanac, else its biome's
 * draft. A biome can span the equator (Perth is "mediterranean"); a catalog
 * can't, so one from the other hemisphere is ignored.
 */
export function selectCatalog(
  biomeId: string,
  lat: number,
  almanac?: RegionCatalog
): RegionCatalog | null {
  if (almanac) return almanac;
  const catalog = loadRegionCatalog(biomeId);
  if (!catalog) return null;
  const mismatched =
    (catalog.hemisphere === "north" && lat < 0) || (catalog.hemisphere === "south" && lat > 0);
  return mismatched ? null : catalog;
}

/**
 * Resolve a date against a region's 72 shifted season windows.
 *
 * Offsets can create gaps and overlaps between neighboring windows, so a
 * single rule decides both cases: the season with the latest start date at
 * or before the query date is the current one.
 */
export function resolveRegionSeason(
  region: string | RegionCatalog,
  dateInput: string | Date,
  year?: number
): ResolvedRegionSeason | null {
  const catalog = typeof region === "string" ? loadRegionCatalog(region) : region;
  if (!catalog) return null;

  const date = toIsoDate(dateInput);
  const y = year ?? Number(date.slice(0, 4));

  const windows = [
    ...windowsForYear(catalog, y - 1),
    ...windowsForYear(catalog, y),
    ...windowsForYear(catalog, y + 1),
  ];

  let best: Window | null = null;
  for (const w of windows) {
    if (w.startDate <= date && (!best || w.startDate > best.startDate)) {
      best = w;
    }
  }
  if (!best) return null;

  const entry = catalog.seasons[String(best.koId)];
  if (!entry) return null;

  return {
    koId: best.koId,
    entry,
    catalog,
    startDate: best.startDate,
    endDate: best.endDate,
  };
}

export function hasRegionCatalog(regionId: string): boolean {
  return loadRegionCatalog(regionId) !== null;
}
