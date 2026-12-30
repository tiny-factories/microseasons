import { NextResponse, type NextRequest } from "next/server";
import { buildSeasonCalendar, cycleYearOf, findCity } from "@tiny-seasons/core";
import { lookupAlmanac } from "@/lib/almanac";

export const maxDuration = 300;

/** Subscribable .ics feed covering the current and next cycle. */
export async function GET(request: NextRequest) {
  const city = findCity(request.nextUrl.searchParams.get("city") ?? "tokyo");
  if (!city) {
    return NextResponse.json({ error: "Unknown city. See /api/v1/cities." }, { status: 404 });
  }
  const { almanac } = await lookupAlmanac(city);
  const year = cycleYearOf(new Date().toISOString().slice(0, 10));
  return new Response(buildSeasonCalendar(city, [year, year + 1], almanac), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="tiny-seasons-${city.id}.ics"`,
    },
  });
}
