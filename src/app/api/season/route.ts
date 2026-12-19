import { NextRequest, NextResponse } from "next/server";
import { getSeasonMoment } from "@/lib/season-service";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const date = searchParams.get("date") ?? undefined;
  const place = searchParams.get("place") ?? undefined;
  const city = searchParams.get("city") ?? undefined;
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");
  const phenology = searchParams.get("phenology") === "true";
  const noWeather = searchParams.get("weather") === "false";

  try {
    const moment = await getSeasonMoment({
      date,
      place,
      city,
      lat: lat != null ? Number(lat) : undefined,
      lon: lon != null ? Number(lon) : undefined,
      includeWeather: !noWeather,
      usePhenology: phenology,
    });
    return NextResponse.json(moment);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
