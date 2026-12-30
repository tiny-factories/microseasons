import type { SeasonMoment } from "./types.js";
import type { DailyClimateSeries } from "./climate.js";

/** Anything that can report current conditions for a point. */
export interface WeatherProvider {
  readonly enabled: boolean;
  getWeatherForLocation(lat: number, lon: number): Promise<SeasonMoment["weather"] | undefined>;
}

export interface GeocodedPlace {
  lat: number;
  lon: number;
  label: string;
}

export interface OpenMeteoOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const WMO_CONDITIONS: Array<[codes: number[], label: string]> = [
  [[0], "Clear"],
  [[1], "Mostly clear"],
  [[2], "Partly cloudy"],
  [[3], "Overcast"],
  [[45, 48], "Fog"],
  [[51, 53, 55], "Drizzle"],
  [[56, 57, 66, 67], "Freezing rain"],
  [[61, 63], "Rain"],
  [[65], "Heavy rain"],
  [[71, 73, 77], "Snow"],
  [[75], "Heavy snow"],
  [[80, 81], "Showers"],
  [[82], "Heavy showers"],
  [[85, 86], "Snow showers"],
  [[95, 96, 99], "Thunderstorm"],
];

export function describeWeatherCode(code: number | undefined): string | undefined {
  return WMO_CONDITIONS.find(([codes]) => codes.includes(code ?? -1))?.[1];
}

/** Keyless weather, climate history and geocoding from open-meteo.com. */
export class OpenMeteoClient implements WeatherProvider {
  readonly enabled = true;
  private fetchImpl: typeof fetch;
  private timeoutMs: number;

  constructor(options: OpenMeteoOptions = {}) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 5_000;
  }

  private async getJson<T>(
    base: string,
    params: Record<string, string | number>,
    timeoutMs = this.timeoutMs
  ): Promise<T> {
    const url = new URL(base);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const res = await this.fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    return (await res.json()) as T;
  }

  async getWeatherForLocation(
    lat: number,
    lon: number
  ): Promise<SeasonMoment["weather"] | undefined> {
    try {
      const data = await this.getJson<{
        current?: {
          temperature_2m?: number;
          precipitation?: number;
          weather_code?: number;
        };
      }>("https://api.open-meteo.com/v1/forecast", {
        latitude: lat,
        longitude: lon,
        current: "temperature_2m,precipitation,weather_code",
        timezone: "auto",
      });
      const now = data.current;
      if (now?.temperature_2m == null) return undefined;

      const condition = describeWeatherCode(now.weather_code);
      const temp = `${Math.round(now.temperature_2m)}°C`;
      return {
        summary: condition ? `${condition}, ${temp}` : temp,
        condition,
        tempC: now.temperature_2m,
        precipMm: now.precipitation,
        provenance: "Open-Meteo",
      };
    } catch {
      return undefined;
    }
  }

  /** Daily history, used to ground generated almanacs in the real climate. */
  async getDailyHistory(
    lat: number,
    lon: number,
    startDate: string,
    endDate: string
  ): Promise<DailyClimateSeries> {
    const data = await this.getJson<{
      daily?: {
        time: string[];
        temperature_2m_max: Array<number | null>;
        temperature_2m_min: Array<number | null>;
        precipitation_sum: Array<number | null>;
        snowfall_sum: Array<number | null>;
      };
    }>(
      "https://archive-api.open-meteo.com/v1/archive",
      {
        latitude: lat,
        longitude: lon,
        start_date: startDate,
        end_date: endDate,
        daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum",
        timezone: "auto",
      },
      30_000
    );
    if (!data.daily?.time?.length) throw new Error("Open-Meteo returned no climate history");
    return {
      dates: data.daily.time,
      highC: data.daily.temperature_2m_max,
      lowC: data.daily.temperature_2m_min,
      precipMm: data.daily.precipitation_sum,
      snowCm: data.daily.snowfall_sum,
    };
  }

  /**
   * Resolve a place name, optionally qualified ("Portland, Maine"). Null when
   * nothing matches, including when the qualifier rules every result out.
   */
  async geocode(query: string): Promise<GeocodedPlace | null> {
    const [name = "", ...qualifiers] = query.split(",").map((part) => part.trim());
    const data = await this.getJson<{
      results?: Array<{
        name: string;
        admin1?: string;
        country?: string;
        country_code?: string;
        latitude: number;
        longitude: number;
      }>;
    }>("https://geocoding-api.open-meteo.com/v1/search", { name, count: qualifiers.length ? 50 : 1 });

    const wanted = qualifiers.filter(Boolean).map(expandQualifier);
    const hit = data.results?.find((place) => {
      const known = [place.admin1, place.country, place.country_code].map((v) => fold(v ?? ""));
      return wanted.every((q) => known.includes(q));
    });
    if (!hit) return null;
    return {
      lat: hit.latitude,
      lon: hit.longitude,
      label: [hit.name, hit.admin1, hit.country].filter(Boolean).join(", "),
    };
  }
}

const fold = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

const QUALIFIER_ALIASES: Record<string, string> = Object.fromEntries(
  (
    "uk:united kingdom,usa:united states,al:alabama,ak:alaska,az:arizona,ar:arkansas,ca:california," +
    "co:colorado,ct:connecticut,dc:district of columbia,de:delaware,fl:florida,ga:georgia,hi:hawaii," +
    "id:idaho,il:illinois,in:indiana,ia:iowa,ks:kansas,ky:kentucky,la:louisiana,me:maine,md:maryland," +
    "ma:massachusetts,mi:michigan,mn:minnesota,ms:mississippi,mo:missouri,mt:montana,ne:nebraska," +
    "nv:nevada,nh:new hampshire,nj:new jersey,nm:new mexico,ny:new york,nc:north carolina," +
    "nd:north dakota,oh:ohio,ok:oklahoma,or:oregon,pa:pennsylvania,ri:rhode island,sc:south carolina," +
    "sd:south dakota,tn:tennessee,tx:texas,ut:utah,vt:vermont,va:virginia,wa:washington," +
    "wv:west virginia,wi:wisconsin,wy:wyoming"
  )
    .split(",")
    .map((pair) => pair.split(":") as [string, string])
);

/** Two-letter codes are read as US states first, the way people write them. */
function expandQualifier(qualifier: string): string {
  const key = fold(qualifier);
  return QUALIFIER_ALIASES[key] ?? key;
}

/** Try each enabled provider in order until one reports conditions. */
export class WeatherChain implements WeatherProvider {
  constructor(private providers: WeatherProvider[]) {}

  get enabled(): boolean {
    return this.providers.some((p) => p.enabled);
  }

  async getWeatherForLocation(lat: number, lon: number) {
    for (const provider of this.providers) {
      if (!provider.enabled) continue;
      const weather = await provider.getWeatherForLocation(lat, lon);
      if (weather) return weather;
    }
    return undefined;
  }
}
