import { listCities, type City } from "./cities.js";

const EARTH_RADIUS_KM = 6371;
/** Beyond this, a metro's seasons are only a loose stand-in for the location. */
const APPROXIMATE_BEYOND_KM = 250;

export interface NearestMetro {
  city: City;
  distanceKm: number;
  /** True when the metro is far enough away that its seasons may not fit. */
  approximate: boolean;
}

export function distanceKm(aLat: number, aLon: number, bLat: number, bLon: number): number {
  const rad = Math.PI / 180;
  const dLat = (bLat - aLat) * rad;
  const dLon = (bLon - aLon) * rad;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * rad) * Math.cos(bLat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Snap a location to the closest catalog metro. Local almanacs are generated
 * per metro, so this bounds how many can ever be generated.
 */
export function nearestMetro(lat: number, lon: number): NearestMetro {
  let best: { city: City; km: number } | null = null;
  for (const city of listCities()) {
    const km = distanceKm(lat, lon, city.lat, city.lon);
    if (!best || km < best.km) best = { city, km };
  }
  if (!best) throw new Error("City catalog is empty");
  return {
    city: best.city,
    distanceKm: Math.round(best.km),
    approximate: best.km > APPROXIMATE_BEYOND_KM,
  };
}
