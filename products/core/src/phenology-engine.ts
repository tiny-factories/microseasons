import { PlanetaryClient } from "./planetary-client.js";

export interface PhenologyResult {
  dateOffsetDays: number;
  historicalNote?: string;
}

/** Estimates local phenology shift from GHCN temperature history vs Japan baseline. */
export class PhenologyEngine {
  constructor(private planetary: PlanetaryClient) {}

  async estimateOffset(
    lat: number,
    lon: number,
    koId: number
  ): Promise<PhenologyResult | null> {
    if (!this.planetary.enabled) return null;

    try {
      const search = await this.planetary.searchSensors(lat, lon, 80);
      const sensor = search?.sensors?.[0];
      if (!sensor?.sensor_id) return null;

      const until = new Date().toISOString().slice(0, 10);
      const since = `${new Date().getFullYear() - 5}-01-01`;

      const series = await this.planetary.getAggregatedReadings(
        sensor.sensor_id,
        since,
        until,
        "air_temperature_c"
      );

      const values = (series?.readings ?? [])
        .map((r) => r.value)
        .filter((v): v is number => typeof v === "number");

      if (values.length < 30) return null;

      const avg = values.reduce((a, b) => a + b, 0) / values.length;
      // Japan baseline ~15°C annual mean for phenology reference; colder → later seasons
      const delta = 15 - avg;
      const dateOffsetDays = Math.round(delta * 4);

      const note =
        dateOffsetDays > 0
          ? `Locally ~${dateOffsetDays} days behind Japan's calendar on average (cooler climate).`
          : dateOffsetDays < 0
            ? `Locally ~${Math.abs(dateOffsetDays)} days ahead of Japan's calendar (warmer climate).`
            : undefined;

      return { dateOffsetDays, historicalNote: note };
    } catch {
      return null;
    }
  }

  /** Apply offset to find effective kō for local phenology (Phase 3). */
  applyOffset(date: string, offsetDays: number): string {
    const d = new Date(`${date}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - offsetDays);
    return d.toISOString().slice(0, 10);
  }
}

export function createPhenologyEngine(planetary?: PlanetaryClient): PhenologyEngine {
  return new PhenologyEngine(
    planetary ??
      new PlanetaryClient({
        apiKey: process.env.PLANETARY_API_KEY,
        apiBase: process.env.PLANETARY_API_BASE,
      })
  );
}
