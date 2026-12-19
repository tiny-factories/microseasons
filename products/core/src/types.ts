export type MajorSeason = "spring" | "summer" | "autumn" | "winter";
export type Energy = "rest" | "build" | "harvest" | "turn" | "wait";

export interface KoCatalogEntry {
  id: number;
  kanji: string;
  romaji: string;
  english: string;
  sekkiId: number;
  sekkiKanji: string;
  sekkiRomaji: string;
  majorSeason: MajorSeason;
  phenomena: string[];
  energyDefault: Energy;
}

export interface KoDateRange {
  startDate: string;
  endDate: string;
}

export type LocationSource = "params" | "ip" | "default";

export interface SeasonMoment {
  date: string;
  location: { lat: number; lon: number; label?: string; source?: LocationSource };
  ko: {
    id: number;
    kanji: string;
    romaji: string;
    english: string;
    sekki: { kanji: string; romaji: string };
    majorSeason: MajorSeason;
    startDate: string;
    endDate: string;
  };
  local: {
    phenomena: string[];
    biome?: string;
    dateOffsetDays?: number;
  };
  region?: {
    id: string;
    name: string;
    seasonName: string;
    startDate: string;
    endDate: string;
    reviewed: boolean;
  };
  vibe: {
    headline: string;
    body: string;
    energy: Energy;
  };
  weather?: {
    summary: string;
    tempC?: number;
    precipMm?: number;
    sensorId?: string;
    provenance: string;
    historicalNote?: string;
  };
  media?: {
    imageUrl?: string;
    imagePrompt?: string;
    arenaBlockId?: string;
  };
}

export interface ResolveOptions {
  lat: number;
  lon: number;
  date?: string | Date;
  label?: string;
  year?: number;
  includeWeather?: boolean;
  biome?: string;
}

export interface RegionSeasonEntry {
  name: string;
  phenomena: string[];
  flora?: string[];
  fauna?: string[];
  weatherCue?: string;
  energy: Energy;
  dateOffsetDays?: number;
}

export interface RegionCatalog {
  id: string;
  name: string;
  hemisphere: "north" | "south" | "equatorial";
  version: number;
  generator: string;
  reviewed: boolean;
  notes?: string;
  seasons: Record<string, RegionSeasonEntry>;
}

export interface BiomeMapping {
  id: string;
  name: string;
  bounds: { minLat: number; maxLat: number; minLon: number; maxLon: number };
  ko: Record<
    string,
    {
      phenomena: string[];
      localFlora?: string[];
      localFauna?: string[];
      localWeatherCue?: string;
    }
  >;
}

export interface Notifier {
  send(
    payload: SeasonMoment,
    channel: "sms" | "push" | "email",
    recipient?: string
  ): Promise<void>;
}

export interface ImageGenOptions {
  moment: SeasonMoment;
  style?: string;
}

export interface ImageGenResult {
  imageUrl?: string;
  imagePrompt: string;
}

export interface ImageGenerator {
  generate(options: ImageGenOptions): Promise<ImageGenResult>;
}
