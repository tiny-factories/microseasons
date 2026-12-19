import { getSeasonMoment } from "@/lib/season-service";

/** Compact payload for iOS WidgetKit / glance surfaces */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat") ?? "35.6762");
  const lon = Number(searchParams.get("lon") ?? "139.6503");

  const moment = await getSeasonMoment({ lat, lon, includeWeather: true });

  return Response.json({
    kanji: moment.ko.kanji,
    romaji: moment.ko.romaji,
    english: moment.ko.english,
    headline: moment.vibe.headline,
    energy: moment.vibe.energy,
    majorSeason: moment.ko.majorSeason,
    koId: moment.ko.id,
    koTotal: 72,
    startDate: moment.ko.startDate,
    endDate: moment.ko.endDate,
    weather: moment.weather?.summary ?? null,
    tempC: moment.weather?.tempC ?? null,
  });
}
