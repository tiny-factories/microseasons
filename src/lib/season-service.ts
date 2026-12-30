import {
  buildSeasonMoment,
  buildYear,
  cityToPlace,
  findCity,
  JAPAN_DEFAULT,
  nearestMetro,
  OpenMeteoClient,
  PlanetaryClient,
  WeatherChain,
  type LocationSource,
  type SeasonMoment,
} from "@tiny-seasons/core";
import { lookupAlmanac } from "./almanac";
import { getYearHistory } from "./history";
import type { AlmanacStatus } from "./almanac/service";

const WEATHER_CACHE_SECONDS = 900;

const cachedFetch: typeof fetch = (input, init) =>
  fetch(input, { ...init, next: { revalidate: WEATHER_CACHE_SECONDS } });

const openMeteo = new OpenMeteoClient({ fetchImpl: cachedFetch });
const weatherProvider = new WeatherChain([
  new PlanetaryClient({
    apiKey: process.env.PLANETARY_API_KEY,
    apiBase: process.env.PLANETARY_API_BASE,
  }),
  openMeteo,
]);

/** A problem with the request itself, safe to show to the caller. */
export class SeasonRequestError extends Error {
  readonly status: 400 | 404 | 503;

  constructor(message: string, status: 400 | 404 | 503) {
    super(message);
    this.status = status;
  }
}

export interface SeasonQuery {
  city?: string;
  place?: string;
  lat?: number;
  lon?: number;
  label?: string;
  date?: string;
  includeWeather?: boolean;
  usePhenology?: boolean;
  /** Where lat/lon came from, when not the caller's own parameters. */
  source?: LocationSource;
}

export interface LocalSeasonMoment extends SeasonMoment {
  metro: { id: string; name: string; country: string; distanceKm: number; approximate: boolean };
  almanac: { status: AlmanacStatus };
}

interface ResolvedLocation {
  lat: number;
  lon: number;
  label?: string;
  source: LocationSource;
}

async function resolveLocation(query: SeasonQuery): Promise<ResolvedLocation> {
  const name = query.city ?? query.place;
  if (name) {
    const city = findCity(name);
    if (city) return { ...cityToPlace(city), source: "params" };
    const place = await openMeteo.geocode(name).catch((error: unknown) => {
      console.error("Place lookup failed:", error);
      throw new SeasonRequestError("Place lookup is unavailable right now. Try again shortly.", 503);
    });
    if (!place) throw new SeasonRequestError(`No place found for "${name}"`, 404);
    return { ...place, source: "params" };
  }

  if (query.lat != null || query.lon != null) {
    const { lat, lon } = query;
    if (
      lat == null ||
      lon == null ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lon) ||
      Math.abs(lat) > 90 ||
      Math.abs(lon) > 180
    ) {
      throw new SeasonRequestError("lat and lon must both be valid coordinates", 400);
    }
    // ~1 km is plenty for weather, and avoids passing on an exact position.
    const round = (n: number) => Math.round(n * 100) / 100;
    return { lat: round(lat), lon: round(lon), label: query.label, source: query.source ?? "params" };
  }

  return { ...cityToPlace(JAPAN_DEFAULT), source: "default" };
}

/** Today by solar time at a longitude; clients that know their own date should send it. */
export function approximateLocalDate(lon: number, now = new Date()): string {
  return new Date(now.getTime() + (lon / 15) * 3_600_000).toISOString().slice(0, 10);
}

function validateDate(date: string): string {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
  if (!parsed || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new SeasonRequestError("date must be a valid YYYY-MM-DD date", 400);
  }
  return date;
}

export async function getSeasonMoment(query: SeasonQuery = {}): Promise<LocalSeasonMoment> {
  const location = await resolveLocation(query);
  const date = query.date ? validateDate(query.date) : approximateLocalDate(location.lon);
  const { city, distanceKm, approximate } = nearestMetro(location.lat, location.lon);
  const { status, almanac } = await lookupAlmanac(city);

  const moment = await buildSeasonMoment({
    lat: location.lat,
    lon: location.lon,
    label: location.label ?? `Near ${city.name}`,
    locationSource: location.source,
    date,
    biome: city.biome,
    almanac,
    weatherProvider,
    includeWeather: query.includeWeather ?? true,
    usePhenology: query.usePhenology ?? false,
  });

  return {
    ...moment,
    metro: { id: city.id, name: city.name, country: city.country, distanceKm, approximate },
    almanac: { status },
  };
}

/** The last year for the metro nearest a location. */
export async function getYear(query: SeasonQuery = {}) {
  const location = await resolveLocation(query);
  const date = query.date ? validateDate(query.date) : approximateLocalDate(location.lon);
  const { city } = nearestMetro(location.lat, location.lon);
  const [{ status, almanac }, history] = await Promise.all([
    lookupAlmanac(city),
    getYearHistory(city, date),
  ]);
  return {
    location: { source: location.source },
    metro: { id: city.id, name: city.name, country: city.country },
    status,
    generator: almanac?.generator ?? null,
    reviewed: almanac?.reviewed ?? null,
    seasons: buildYear({ lat: city.lat, biome: city.biome, date, almanac, history }),
  };
}

/** The flat shape small surfaces (extension, menu bar, widgets) render directly. */
export function toGlance(moment: LocalSeasonMoment) {
  const { ko, region, local, weather, almanac } = moment;
  return {
    date: moment.date,
    place: moment.location.label ?? moment.metro.name,
    metro: moment.metro,
    /** False when we only have Japan's season to show for a place outside Japan. */
    isLocal: Boolean(region) || almanac.status === "canonical",
    almanacStatus: almanac.status,
    name: region?.seasonName ?? ko.english,
    notice: region
      ? moment.vibe.body.split(" Out there:")[0]!
      : `${ko.romaji}, season ${ko.id} of 72 in Japan's calendar.`,
    season: local.majorSeason,
    startDate: region?.startDate ?? ko.startDate,
    endDate: region?.endDate ?? ko.endDate,
    palette: moment.palette,
    art: moment.art,
    koId: ko.id,
    koTotal: 72,
    kanji: ko.kanji,
    romaji: ko.romaji,
    english: ko.english,
    majorSeason: ko.majorSeason,
    headline: moment.vibe.headline,
    energy: moment.vibe.energy,
    weather: weather?.summary ?? null,
    condition: weather?.condition ?? null,
    tempC: weather?.tempC ?? null,
  };
}
