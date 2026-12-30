import { NextResponse } from "next/server";
import { cycleYearOf, loadKoCatalog, loadKoDates, loadSekkiCatalog, seasonPalette } from "@tiny-seasons/core";

export const dynamic = "force-dynamic";

const TOKYO_LATITUDE = 35.7;

const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * The original microseasons.vercel.app endpoint: Japan's 24 sekki with their
 * kō nested as `subDivisions`. Same field names, now complete and dated for the
 * current cycle. `imageUrl`, `soundUrl` and `quote` were placeholders and are gone.
 */
export async function GET() {
  const dates = loadKoDates(cycleYearOf(new Date().toISOString().slice(0, 10)));
  const catalog = loadKoCatalog();
  const colors = (id: number) => {
    const { bg, accent } = seasonPalette(id, TOKYO_LATITUDE).light;
    return [bg, accent];
  };

  const sekki = loadSekkiCatalog().map((entry) => {
    const kos = catalog.filter((ko) => ko.sekkiId === entry.id);
    const first = kos[0]!;
    return {
      name: entry.romaji,
      start: dates[String(first.id)]!.startDate,
      end: dates[String(kos.at(-1)!.id)]!.endDate,
      description: entry.english,
      nameJapanese: entry.kanji,
      colorMatrix: colors(first.id),
      slug: slugify(entry.romaji),
      subDivisions: kos.map((ko) => ({
        name: ko.romaji,
        start: dates[String(ko.id)]!.startDate,
        end: dates[String(ko.id)]!.endDate,
        description: ko.english,
        nameJapanese: ko.kanji,
        colorMatrix: colors(ko.id),
        slug: slugify(ko.romaji),
      })),
    };
  });
  return NextResponse.json(sekki);
}
