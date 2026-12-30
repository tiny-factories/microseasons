import type { SeasonWeather } from "./climate.js";
import { cycleYearOf } from "./calendar.js";
import { loadKoCatalog, loadKoDates } from "./data.js";
import { localMajorSeason, seasonArt, seasonPalette, type SeasonArt, type SeasonPalette } from "./local-season.js";
import { selectCatalog } from "./region-resolver.js";
import type { MajorSeason, RegionCatalog } from "./types.js";
import { seasonNotice } from "./vibe-engine.js";

export interface YearSeason {
  id: number;
  startDate: string;
  endDate: string;
  /** Local name, or Japan's when the place has none. */
  name: string;
  notice: string;
  isLocal: boolean;
  season: MajorSeason | null;
  japan: { kanji: string; romaji: string; english: string };
  palette: SeasonPalette;
  art: SeasonArt;
  /** What the weather did that time; null when there is no record yet. */
  weather: SeasonWeather | null;
}

export interface BuildYearOptions {
  lat: number;
  biome: string;
  /** The last day to include, usually today. */
  date: string;
  almanac?: RegionCatalog;
  history?: Record<string, SeasonWeather>;
}

/** The last year as 72 seasons in calendar order, each at its latest occurrence up to `date`. */
export function buildYear({ lat, biome, date, almanac, history }: BuildYearOptions): YearSeason[] {
  const cycle = cycleYearOf(date);
  const current = loadKoDates(cycle);
  const previous = loadKoDates(cycle - 1);
  const catalog = selectCatalog(biome, lat, almanac);

  return loadKoCatalog().map((ko) => {
    const key = String(ko.id);
    const range = current[key]!.startDate <= date ? current[key]! : previous[key]!;
    const local = catalog?.seasons[key];
    return {
      id: ko.id,
      startDate: range.startDate,
      endDate: range.endDate,
      name: local?.name ?? ko.english,
      notice: local ? seasonNotice(local) : `${ko.romaji}, season ${ko.id} of 72 in Japan's calendar.`,
      isLocal: Boolean(local) || biome === "japan",
      season: localMajorSeason(ko.majorSeason, lat),
      japan: { kanji: ko.kanji, romaji: ko.romaji, english: ko.english },
      palette: seasonPalette(ko.id, lat),
      art: seasonArt(ko.id, lat),
      weather: history?.[range.startDate] ?? null,
    };
  });
}
