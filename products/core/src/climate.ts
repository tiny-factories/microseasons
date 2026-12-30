import { seasonResolver } from "./resolver.js";

export interface DailyClimateSeries {
  dates: string[];
  highC: Array<number | null>;
  lowC: Array<number | null>;
  precipMm: Array<number | null>;
  snowCm: Array<number | null>;
}

/** Typical conditions during one kō-length slot of the year. */
export interface SlotClimate {
  highC: number;
  lowC: number;
  /** Share of days with ≥1mm of precipitation, 0–1. */
  wetDayShare: number;
  /** Share of days whose low is at or below freezing, 0–1. */
  frostDayShare: number;
  /** Share of days with measurable snowfall, 0–1. */
  snowDayShare: number;
}

/** What the weather did during one past occurrence of a season. */
export interface SeasonWeather {
  highC: number;
  lowC: number;
  wetDays: number;
  snowDays: number;
  /** Days with a record; recent seasons can be incomplete. */
  days: number;
}

/** Observed weather per season occurrence, keyed by the season's start date. */
export function summarizeHistory(series: DailyClimateSeries): Record<string, SeasonWeather> {
  const seasons: Record<string, SeasonWeather> = {};
  series.dates.forEach((date, i) => {
    const high = series.highC[i];
    const low = series.lowC[i];
    if (high == null || low == null) return;
    const key = seasonResolver.resolveKoForDate(date).dates.startDate;
    const s = (seasons[key] ??= { highC: 0, lowC: 0, wetDays: 0, snowDays: 0, days: 0 });
    s.days += 1;
    s.highC += high;
    s.lowC += low;
    if ((series.precipMm[i] ?? 0) >= 1) s.wetDays += 1;
    if ((series.snowCm[i] ?? 0) > 0.1) s.snowDays += 1;
  });
  for (const s of Object.values(seasons)) {
    s.highC = Number((s.highC / s.days).toFixed(1));
    s.lowC = Number((s.lowC / s.days).toFixed(1));
  }
  return seasons;
}

/** Average a multi-year daily series into the 72 kō slots. */
export function summarizeClimate(series: DailyClimateSeries): Record<string, SlotClimate> {
  const slots = new Map<
    number,
    { days: number; high: number; low: number; wet: number; frost: number; snow: number }
  >();

  series.dates.forEach((date, i) => {
    const high = series.highC[i];
    const low = series.lowC[i];
    if (high == null || low == null) return;
    const id = seasonResolver.resolveKoIdForDate(date);
    const s = slots.get(id) ?? { days: 0, high: 0, low: 0, wet: 0, frost: 0, snow: 0 };
    s.days += 1;
    s.high += high;
    s.low += low;
    if ((series.precipMm[i] ?? 0) >= 1) s.wet += 1;
    if (low <= 0) s.frost += 1;
    if ((series.snowCm[i] ?? 0) > 0.1) s.snow += 1;
    slots.set(id, s);
  });

  const round = (n: number, digits: number) => Number(n.toFixed(digits));
  const result: Record<string, SlotClimate> = {};
  for (const [id, s] of slots) {
    result[String(id)] = {
      highC: round(s.high / s.days, 1),
      lowC: round(s.low / s.days, 1),
      wetDayShare: round(s.wet / s.days, 2),
      frostDayShare: round(s.frost / s.days, 2),
      snowDayShare: round(s.snow / s.days, 2),
    };
  }
  return result;
}
