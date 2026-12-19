import { loadKoCatalog, loadKoDates } from "./data.js";
import type { KoCatalogEntry, KoDateRange } from "./types.js";

function toIsoDate(input: string | Date): string {
  if (typeof input === "string") return input.slice(0, 10);
  return input.toISOString().slice(0, 10);
}

function parseDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function isWithinRange(date: string, range: KoDateRange): boolean {
  const t = parseDate(date).getTime();
  return t >= parseDate(range.startDate).getTime() && t <= parseDate(range.endDate).getTime();
}

export interface ResolvedKo {
  entry: KoCatalogEntry;
  dates: KoDateRange;
}

export class SeasonResolver {
  /**
   * Find the kō containing `dateInput`. `year` is the cycle year (the year
   * whose Risshun starts the cycle); when omitted, both cycles that can
   * contain the date are checked.
   */
  resolveKoForDate(dateInput: string | Date, year?: number): ResolvedKo {
    const date = toIsoDate(dateInput);
    const calendarYear = parseDate(date).getUTCFullYear();
    const cycles = year != null ? [year, calendarYear, calendarYear - 1] : [calendarYear, calendarYear - 1];
    const catalog = loadKoCatalog();

    for (const cycle of cycles) {
      const dates = loadKoDates(cycle);
      for (const entry of catalog) {
        const range = dates[String(entry.id)];
        if (range && isWithinRange(date, range)) {
          return { entry, dates: range };
        }
      }
    }

    throw new Error(`No kō found for date ${date}`);
  }

  resolveKoIdForDate(dateInput: string | Date, year?: number): number {
    return this.resolveKoForDate(dateInput, year).entry.id;
  }

  didKoChange(before: string | Date, after: string | Date): boolean {
    return (
      this.resolveKoIdForDate(before) !== this.resolveKoIdForDate(after)
    );
  }

  getNextKo(currentId: number): KoCatalogEntry | null {
    const catalog = loadKoCatalog();
    return catalog.find((k) => k.id === currentId + 1) ?? catalog[0] ?? null;
  }
}

export const seasonResolver = new SeasonResolver();
