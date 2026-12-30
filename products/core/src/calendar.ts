import type { City } from "./cities.js";
import { loadKoCatalog, loadKoDates } from "./data.js";
import type { RegionCatalog } from "./types.js";

/** The kō cycle a date belongs to; cycles start at Risshun, around February 4. */
export function cycleYearOf(date: string): number {
  const year = Number(date.slice(0, 4));
  return date < loadKoDates(year)["1"]!.startDate ? year - 1 : year;
}

function nextDay(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y!, m! - 1, d! + 1)).toISOString().slice(0, 10);
}

const compact = (iso: string) => iso.replaceAll("-", "");
const escapeText = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\r?\n/g, "\\n");

/** RFC 5545 limits lines to 75 octets; continuations start with a space. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const lines: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const width = encoder.encode(char).length;
    if (size + width > 75) {
      lines.push(current);
      current = " ";
      size = 1;
    }
    current += char;
    size += width;
  }
  return [...lines, current].join("\r\n");
}

/** An iCalendar feed of all-day events, using local seasons when an almanac is given. */
export function buildSeasonCalendar(
  city: City,
  cycleYears: number[],
  almanac?: RegionCatalog,
  now = new Date()
): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const title = almanac || city.biome === "japan" ? `Tiny Seasons: ${city.name}` : "Tiny Seasons: Japan";
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Tiny Factories//Tiny Seasons//EN",
    `X-WR-CALNAME:${escapeText(title)}`,
  ];
  for (const year of cycleYears) {
    const dates = loadKoDates(year);
    for (const ko of loadKoCatalog()) {
      const range = dates[String(ko.id)]!;
      const local = almanac?.seasons[String(ko.id)];
      const japan = `${ko.kanji} ${ko.romaji}: ${ko.english}`;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${city.id}-${year}-${ko.id}@tiny-seasons`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${compact(range.startDate)}`,
        `DTEND;VALUE=DATE:${compact(nextDay(range.endDate))}`,
        `SUMMARY:${escapeText(local?.name ?? ko.english)}`,
        `DESCRIPTION:${escapeText([local?.notice, japan].filter(Boolean).join("\n"))}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT"
      );
    }
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
