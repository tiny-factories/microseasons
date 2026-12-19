import { Suspense } from "react";
import { CityPicker } from "@/components/CityPicker";
import { getSeasonMoment } from "@/lib/season-service";
import { cityToPlace, CONTINENT_LABELS, findCity, listCitiesByContinent, resolveCity } from "@tiny-seasons/core";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ city?: string }>;
}) {
  const params = await searchParams;
  const cityId = params.city ?? "tokyo";
  const city = findCity(cityId) ?? resolveCity("tokyo");
  const place = cityToPlace(city);

  const moment = await getSeasonMoment({
    lat: place.lat,
    lon: place.lon,
    label: place.label,
    biome: place.biome,
  });

  const byContinent = listCitiesByContinent();
  const continents = (Object.keys(CONTINENT_LABELS) as Array<keyof typeof CONTINENT_LABELS>).map(
    (id) => ({
      id,
      label: CONTINENT_LABELS[id],
      cities: byContinent[id].map((c) => ({
        id: c.id,
        name: c.name,
        country: c.country,
      })),
    })
  );

  return (
    <main className="mx-auto max-w-lg px-6 py-16">
      <Suspense fallback={<div className="mb-10 h-10 animate-pulse rounded-lg bg-[var(--color-border)]" />}>
        <CityPicker continents={continents} currentCityId={city.id} />
      </Suspense>

      <p className="text-sm uppercase tracking-widest text-[var(--color-muted)]">
        {moment.ko.majorSeason} · {moment.ko.sekki.romaji}
      </p>
      <p className="mt-1 text-xs text-[var(--color-muted)]">{place.label}</p>
      <h1 className="mt-2 text-5xl font-light">{moment.ko.kanji}</h1>
      <p className="mt-1 text-lg text-[var(--color-muted)]">{moment.ko.romaji}</p>
      {moment.region && (
        <p className="mt-6 text-sm">
          <span className="block text-xs uppercase tracking-widest text-[var(--color-muted)]">
            {moment.region.name} · {moment.region.startDate} – {moment.region.endDate}
            {moment.region.reviewed ? "" : " · draft"}
          </span>
          <span className="mt-1 block text-lg">{moment.region.seasonName}</span>
        </p>
      )}
      <p className="mt-6 text-xl font-medium">{moment.vibe.headline}</p>
      <p className="mt-3 leading-relaxed text-[var(--color-muted)]">{moment.vibe.body}</p>
      {moment.weather && (
        <p className="mt-6 rounded-lg border border-[var(--color-border)] px-4 py-3 text-sm">
          {moment.weather.summary}
        </p>
      )}
      <p className="mt-8 text-xs text-[var(--color-muted)]">
        Kō {moment.ko.id}/72 · {moment.ko.startDate} – {moment.ko.endDate}
        {moment.local.biome ? ` · ${moment.local.biome}` : ""}
      </p>
    </main>
  );
}
