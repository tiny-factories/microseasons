import { NextResponse, type NextRequest } from "next/server";
import type { LocationSource } from "@tiny-seasons/core";
import type { AlmanacStatus } from "./almanac/service";
import { SeasonRequestError, type SeasonQuery } from "./season-service";

/** Reads location, date and options; falls back to Vercel's IP location headers. */
export function parseSeasonQuery(request: NextRequest): SeasonQuery {
  const params = request.nextUrl.searchParams;
  const text = (key: string) => params.get(key)?.trim() || undefined;
  const number = (key: string) => (text(key) == null ? undefined : Number(text(key)));

  const query: SeasonQuery = {
    city: text("city"),
    place: text("place"),
    lat: number("lat"),
    lon: number("lon"),
    date: text("date"),
    includeWeather: params.get("weather") !== "false",
    usePhenology: params.get("phenology") === "true",
  };

  const { headers } = request;
  const ipLat = headers.get("x-vercel-ip-latitude");
  const ipLon = headers.get("x-vercel-ip-longitude");
  const hasLocation = query.city || query.place || query.lat != null || query.lon != null;
  if (!hasLocation && ipLat && ipLon) {
    query.lat = Number(ipLat);
    query.lon = Number(ipLon);
    query.source = "ip";
    const ipCity = headers.get("x-vercel-ip-city");
    if (ipCity) query.label = decodeURIComponent(ipCity);
  }
  return query;
}

/** Shared caches may keep a response only if the URL alone determined it. */
export function cacheHeaders(
  source: LocationSource | undefined,
  status: AlmanacStatus,
  policy = "public, max-age=300, s-maxage=900, stale-while-revalidate=3600"
): HeadersInit {
  const shareable = source === "params" && status !== "generating";
  return { "Cache-Control": shareable ? policy : "private, no-store" };
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof SeasonRequestError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
}
