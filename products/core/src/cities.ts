import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_ROOT = path.join(__dirname, "..", "schema");

export type Continent =
  | "africa"
  | "asia"
  | "europe"
  | "north_america"
  | "south_america"
  | "oceania";

export interface City {
  id: string;
  name: string;
  country: string;
  continent: Continent;
  lat: number;
  lon: number;
  biome: string;
  aliases: string[];
}

export const CONTINENT_LABELS: Record<Continent, string> = {
  africa: "Africa",
  asia: "Asia",
  europe: "Europe",
  north_america: "North America",
  south_america: "South America",
  oceania: "Oceania",
};

let citiesCache: City[] | null = null;
let lookupCache: Map<string, City> | null = null;

function normalizeKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[_\s]+/g, "-")
    .replace(/-+/g, "-");
}

function loadCities(): City[] {
  if (!citiesCache) {
    const file = path.join(SCHEMA_ROOT, "cities", "catalog.json");
    citiesCache = JSON.parse(fs.readFileSync(file, "utf8")) as City[];
  }
  return citiesCache;
}

function buildLookup(): Map<string, City> {
  if (lookupCache) return lookupCache;

  lookupCache = new Map();
  for (const city of loadCities()) {
    lookupCache.set(normalizeKey(city.id), city);
    lookupCache.set(normalizeKey(city.name), city);
    for (const alias of city.aliases) {
      lookupCache.set(normalizeKey(alias), city);
    }
  }
  return lookupCache;
}

export function listCities(): City[] {
  return loadCities();
}

export function listCitiesByContinent(): Record<Continent, City[]> {
  const grouped = {} as Record<Continent, City[]>;
  for (const continent of Object.keys(CONTINENT_LABELS) as Continent[]) {
    grouped[continent] = [];
  }
  for (const city of loadCities()) {
    grouped[city.continent].push(city);
  }
  return grouped;
}

export function findCity(query: string): City | null {
  const exact = buildLookup().get(normalizeKey(query));
  if (exact) return exact;
  // "Portland, United States" is a metro; "Portland, Maine" is not.
  const [name = "", country, ...rest] = query.split(",");
  if (country == null || rest.length) return null;
  const city = buildLookup().get(normalizeKey(name));
  return city && normalizeKey(city.country) === normalizeKey(country) ? city : null;
}

export function resolveCity(query: string): City {
  const city = findCity(query);
  if (!city) {
    const ids = loadCities()
      .slice(0, 8)
      .map((c) => c.id)
      .join(", ");
    throw new Error(
      `Unknown place "${query}". Try a major city id or name (e.g. ${ids}…). Run \`ts places\` for the full list.`
    );
  }
  return city;
}

export function cityToPlace(city: City) {
  return {
    lat: city.lat,
    lon: city.lon,
    label: `${city.name}, ${city.country}`,
    biome: city.biome,
    cityId: city.id,
    continent: city.continent,
  };
}

/** @deprecated use resolveCity — kept for backwards compatibility */
export function getDefaultCity(): City {
  return resolveCity("tokyo");
}
