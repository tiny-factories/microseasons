import type { KoDateRange } from "./types.js";

/**
 * Astronomical kō dates.
 *
 * Each of the 72 kō spans 5° of the sun's apparent ecliptic longitude,
 * starting with kō 1 at 315° (Risshun, ~Feb 4). A kō's start date is the
 * Japan Standard Time calendar day on which the sun crosses its longitude,
 * matching how NAOJ dates the 24 sekki.
 *
 * Solar position uses the low-precision algorithm from Meeus, "Astronomical
 * Algorithms" ch. 25 (~0.01°, i.e. ~15 minutes of timing error).
 */

const DEG = Math.PI / 180;
const MS_PER_DAY = 86_400_000;
const JD_UNIX_EPOCH = 2440587.5;
const JST_OFFSET_MS = 9 * 3_600_000;
const TROPICAL_YEAR_DAYS = 365.24219;
/** TT − UT, close enough for 2000–2100 at this precision. */
const DELTA_T_DAYS = 69 / 86_400;

export const KO_COUNT = 72;
const KO_1_LONGITUDE = 315;
const KO_STEP_DEGREES = 5;

function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/** Apparent geocentric ecliptic longitude of the sun (degrees) at a Julian Day (UT). */
export function solarLongitude(jdUt: number): number {
  const t = (jdUt + DELTA_T_DAYS - 2451545.0) / 36525;
  const l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const m = (357.52911 + 35999.05029 * t - 0.0001537 * t * t) * DEG;
  const c =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(m) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * m) +
    0.000289 * Math.sin(3 * m);
  const omega = (125.04 - 1934.136 * t) * DEG;
  return normalizeDegrees(l0 + c - 0.00569 - 0.00478 * Math.sin(omega));
}

function dateToJd(date: Date): number {
  return date.getTime() / MS_PER_DAY + JD_UNIX_EPOCH;
}

function jdToDate(jd: number): Date {
  return new Date((jd - JD_UNIX_EPOCH) * MS_PER_DAY);
}

/** Instant (UTC) the sun reaches `targetDeg`, searching near `guess`. */
export function findSolarLongitudeCrossing(targetDeg: number, guess: Date): Date {
  let jd = dateToJd(guess);
  for (let i = 0; i < 20; i++) {
    // Signed shortest angular distance, in (-180, 180]
    const diff = ((targetDeg - solarLongitude(jd) + 540) % 360) - 180;
    jd += (diff / 360) * TROPICAL_YEAR_DAYS;
    if (Math.abs(diff) < 1e-6) break;
  }
  return jdToDate(jd);
}

/** ISO calendar date (YYYY-MM-DD) of an instant in Japan Standard Time. */
function toJstIsoDate(instant: Date): string {
  return new Date(instant.getTime() + JST_OFFSET_MS).toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** JST start date of kō `koId` in the cycle beginning at Risshun of `cycleYear`. */
function koStartDate(cycleYear: number, koId: number): string {
  const target = normalizeDegrees(KO_1_LONGITUDE + (koId - 1) * KO_STEP_DEGREES);
  // Risshun falls ~Feb 4; each kō is ~5.07 days on average.
  const guess = new Date(
    Date.UTC(cycleYear, 1, 4) + (koId - 1) * (TROPICAL_YEAR_DAYS / KO_COUNT) * MS_PER_DAY
  );
  return toJstIsoDate(findSolarLongitudeCrossing(target, guess));
}

const cycleCache = new Map<number, Record<string, KoDateRange>>();

/**
 * Date ranges for all 72 kō in the cycle that begins at Risshun of
 * `cycleYear` (e.g. 2026 → Feb 4 2026 through Feb 3 2027). Keys are kō ids.
 */
export function computeKoDates(cycleYear: number): Record<string, KoDateRange> {
  const cached = cycleCache.get(cycleYear);
  if (cached) return cached;

  const starts: string[] = [];
  for (let id = 1; id <= KO_COUNT; id++) starts.push(koStartDate(cycleYear, id));
  starts.push(koStartDate(cycleYear + 1, 1));

  const dates: Record<string, KoDateRange> = {};
  for (let i = 0; i < KO_COUNT; i++) {
    dates[String(i + 1)] = { startDate: starts[i]!, endDate: addDays(starts[i + 1]!, -1) };
  }
  cycleCache.set(cycleYear, dates);
  return dates;
}
