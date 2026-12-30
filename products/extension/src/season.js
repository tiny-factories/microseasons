import { API_BASE } from "./config.js";

const CACHE_KEY = "glance";
const YEAR_KEY = "year";
const PLACE_KEY = "place";
const FRESH_MS = 15 * 60_000;

/** The user's own calendar date, which the server can't know. */
export function localDate(now = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** `place` is null, { name } or { lat, lon }. */
export function glanceUrl(place, date, base = API_BASE) {
  const url = new URL("/api/v1/widget", base);
  url.searchParams.set("date", date);
  if (place?.name) url.searchParams.set("place", place.name);
  else if (place) {
    url.searchParams.set("lat", place.lat);
    url.searchParams.set("lon", place.lon);
  }
  return url.href;
}

function readJson(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export const getPlace = () => readJson(PLACE_KEY);
export const setPlace = (place) => localStorage.setItem(PLACE_KEY, JSON.stringify(place));

/** Last response for this place; `fresh` is false when it should be refetched. */
export function readCache(place, now = new Date()) {
  const cached = readJson(CACHE_KEY);
  if (!cached || cached.place !== JSON.stringify(place)) return null;
  const fresh =
    cached.date === localDate(now) &&
    now.getTime() - cached.savedAt < FRESH_MS &&
    cached.data.almanacStatus !== "generating";
  return { data: cached.data, fresh };
}

export async function fetchGlance(place, now = new Date()) {
  const date = localDate(now);
  const res = await fetch(glanceUrl(place, date), { signal: AbortSignal.timeout(10_000) });
  if (!res.ok) {
    const error = new Error(`Tiny Seasons API returned ${res.status}`);
    error.status = res.status;
    throw error;
  }
  const data = await res.json();
  localStorage.setItem(
    CACHE_KEY,
    JSON.stringify({ place: JSON.stringify(place), date, savedAt: now.getTime(), data })
  );
  return data;
}

/** The last year for a metro, fetched at most once a day. */
export async function fetchYear(metroId, status, now = new Date()) {
  const key = `${metroId}/${localDate(now)}/${status}`;
  const cached = readJson(YEAR_KEY);
  if (cached?.key === key) return cached.seasons;
  const url = new URL("/api/v1/almanac", API_BASE);
  url.searchParams.set("city", metroId);
  url.searchParams.set("date", localDate(now));
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`Tiny Seasons API returned ${res.status}`);
  const { seasons } = await res.json();
  localStorage.setItem(YEAR_KEY, JSON.stringify({ key, seasons }));
  return seasons;
}

/** "Highs near 45°F, rain on 3 of 5 days" */
export function describePast(weather, locale) {
  if (!weather) return "";
  const { highC, wetDays, snowDays, days } = weather;
  const falling =
    snowDays > 0 ? `snow on ${snowDays} of ${days} days` : wetDays > 0 ? `rain on ${wetDays} of ${days} days` : "dry";
  return `Highs near ${formatTemp(highC, locale)}, ${falling}`;
}

/** Fahrenheit where people use it, Celsius elsewhere. */
export function formatTemp(tempC, locale = navigator.language) {
  const region = new Intl.Locale(locale).maximize().region;
  const usesFahrenheit = ["US", "BS", "BZ", "KY", "LR", "PW", "FM", "MH"].includes(region);
  return usesFahrenheit ? `${Math.round((tempC * 9) / 5 + 32)}°F` : `${Math.round(tempC)}°C`;
}

export function formatDates(start, end, locale = navigator.language) {
  const format = new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", timeZone: "UTC" });
  return format.formatRange(new Date(`${start}T00:00:00Z`), new Date(`${end}T00:00:00Z`));
}
