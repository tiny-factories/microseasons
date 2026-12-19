import {
  buildJapanSeasonMoment,
  buildSeasonMoment,
  cityToPlace,
  findCity,
  JAPAN_DEFAULT,
  resolvePlace,
  type ResolveOptions,
} from "@tiny-seasons/core";

export async function getSeasonMoment(
  options: Partial<ResolveOptions> & {
    place?: string;
    city?: string;
    usePhenology?: boolean;
  } = {}
) {
  if (options.city) {
    const city = findCity(options.city);
    if (city) {
      const place = cityToPlace(city);
      return buildSeasonMoment({
        lat: place.lat,
        lon: place.lon,
        label: place.label,
        biome: place.biome,
        date: options.date,
        includeWeather: options.includeWeather ?? true,
        usePhenology: options.usePhenology ?? false,
      });
    }
  }

  if (options.place) {
    const place = resolvePlace(options.place);
    return buildSeasonMoment({
      lat: place.lat,
      lon: place.lon,
      label: place.label,
      biome: place.biome,
      date: options.date,
      includeWeather: options.includeWeather ?? true,
      usePhenology: options.usePhenology ?? false,
    });
  }

  if (options.lat != null && options.lon != null) {
    return buildSeasonMoment({
      lat: options.lat,
      lon: options.lon,
      label: options.label,
      date: options.date,
      biome: options.biome,
      includeWeather: options.includeWeather ?? true,
      usePhenology: options.usePhenology ?? false,
    });
  }

  const place = cityToPlace(JAPAN_DEFAULT);
  return buildJapanSeasonMoment(options.date, {
    includeWeather: options.includeWeather ?? true,
    usePhenology: options.usePhenology ?? false,
  });
}

export { buildJapanSeasonMoment, buildSeasonMoment, resolvePlace };
