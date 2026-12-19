import { NextResponse } from "next/server";
import { CONTINENT_LABELS, listCitiesByContinent } from "@tiny-seasons/core";

export async function GET() {
  const byContinent = listCitiesByContinent();

  const continents = (Object.keys(CONTINENT_LABELS) as Array<keyof typeof CONTINENT_LABELS>).map(
    (id) => ({
      id,
      label: CONTINENT_LABELS[id],
      cities: byContinent[id].map((c) => ({
        id: c.id,
        name: c.name,
        country: c.country,
        lat: c.lat,
        lon: c.lon,
        biome: c.biome,
      })),
    })
  );

  return NextResponse.json({ continents });
}
