import { NextResponse, type NextRequest } from "next/server";
import { cacheHeaders, errorResponse, parseSeasonQuery } from "@/lib/season-request";
import { getYear } from "@/lib/season-service";

export const maxDuration = 300;

/** The last year as 72 seasons: local names, Japan's, and the weather each one had. */
export async function GET(request: NextRequest) {
  try {
    const { location, ...year } = await getYear(parseSeasonQuery(request));
    return NextResponse.json(year, {
      headers: cacheHeaders(location.source, year.status, "public, max-age=3600, s-maxage=21600"),
    });
  } catch (error) {
    return errorResponse(error);
  }
}
