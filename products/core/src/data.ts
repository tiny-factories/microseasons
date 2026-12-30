import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import type {
  BiomeMapping,
  KoCatalogEntry,
  KoDateRange,
  RegionCatalog,
  SekkiCatalogEntry,
} from "./types.js";
import { resolveCity } from "./cities.js";
import { computeKoDates } from "./solar-terms.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_ROOT = path.join(__dirname, "..", "schema");

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(SCHEMA_ROOT, relativePath);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as T;
}

let catalogCache: KoCatalogEntry[] | null = null;
export function loadKoCatalog(): KoCatalogEntry[] {
  if (!catalogCache) {
    catalogCache = readJson<KoCatalogEntry[]>("ko/catalog.json");
  }
  return catalogCache;
}

let sekkiCache: SekkiCatalogEntry[] | null = null;
export function loadSekkiCatalog(): SekkiCatalogEntry[] {
  sekkiCache ??= readJson<SekkiCatalogEntry[]>("sekki/catalog.json");
  return sekkiCache;
}

/**
 * kō date ranges for the cycle starting at Risshun of `year`
 * (Feb ~4 `year` → Feb ~3 `year + 1`), computed from the sun's position.
 */
export function loadKoDates(year: number): Record<string, KoDateRange> {
  return computeKoDates(year);
}

export function loadBiome(id: string): BiomeMapping | null {
  try {
    return readJson<BiomeMapping>(`biomes/${id}.json`);
  } catch {
    return null;
  }
}

export function listBiomeIds(): string[] {
  const dir = path.join(SCHEMA_ROOT, "biomes");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

const regionCache = new Map<string, RegionCatalog | null>();

export function loadRegionCatalog(id: string): RegionCatalog | null {
  if (!regionCache.has(id)) {
    try {
      regionCache.set(id, readJson<RegionCatalog>(`regions/${id}.json`));
    } catch {
      regionCache.set(id, null);
    }
  }
  return regionCache.get(id) ?? null;
}

export function listRegionIds(): string[] {
  const dir = path.join(SCHEMA_ROOT, "regions");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => f.replace(/\.json$/, ""));
}

export const JAPAN_DEFAULT = resolveCity("tokyo");
