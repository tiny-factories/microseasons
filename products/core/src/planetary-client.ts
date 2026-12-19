import type { SeasonMoment } from "./types.js";

export interface PlanetaryClientOptions {
  apiKey?: string;
  apiBase?: string;
  fetchImpl?: typeof fetch;
}

interface McpResponse {
  result?: {
    content?: Array<{ type: string; text?: string }>;
  };
  error?: { message: string };
}

function parseToolResult<T>(response: McpResponse): T {
  if (response.error) throw new Error(response.error.message);
  const text = response.result?.content?.find((c) => c.type === "text")?.text;
  if (!text) throw new Error("Empty MCP tool response");
  return JSON.parse(text) as T;
}

export class PlanetaryClient {
  private apiKey?: string;
  private apiBase: string;
  private fetchImpl: typeof fetch;

  constructor(options: PlanetaryClientOptions = {}) {
    this.apiKey = options.apiKey;
    this.apiBase = (options.apiBase ?? "https://api.planetary.software").replace(/\/+$/, "");
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  get enabled(): boolean {
    return Boolean(this.apiKey);
  }

  private async callTool<T>(name: string, args: Record<string, unknown>): Promise<T> {
    if (!this.apiKey) return null as T;

    const res = await this.fetchImpl(`${this.apiBase}/api/v1/atlas/mcp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": this.apiKey,
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name, arguments: args },
      }),
    });

    if (!res.ok) {
      throw new Error(`Planetary MCP ${res.status}: ${await res.text()}`);
    }

    return parseToolResult<T>(await res.json());
  }

  async searchSensors(lat: number, lon: number, radiusKm = 50) {
    return this.callTool<{ sensors?: Array<{ sensor_id: string; name?: string }> }>(
      "search_sensors",
      {
        latitude: lat,
        longitude: lon,
        radius_km: radiusKm,
        limit: 5,
      }
    );
  }

  async getLatestReading(sensorId: string) {
    return this.callTool<{
      readings?: Array<{
        timestamp?: string;
        measurements?: Record<string, number>;
      }>;
    }>("get_readings", { sensor_id: sensorId, mode: "latest" });
  }

  async getAggregatedReadings(
    sensorId: string,
    since: string,
    until: string,
    parameter: string
  ) {
    return this.callTool<{
      readings?: Array<{ timestamp?: string; value?: number }>;
    }>("get_readings", {
      sensor_id: sensorId,
      since,
      until,
      aggregate: { interval: "1 day", function: "avg", parameter },
    });
  }

  async getWeatherForLocation(
    lat: number,
    lon: number
  ): Promise<SeasonMoment["weather"] | undefined> {
    if (!this.enabled) return undefined;

    try {
      const search = await this.searchSensors(lat, lon);
      const sensor = search?.sensors?.[0];
      if (!sensor?.sensor_id) return undefined;

      const latest = await this.getLatestReading(sensor.sensor_id);
      const reading = latest?.readings?.[0];
      const m = reading?.measurements ?? {};
      const tempC = m.air_temperature_c ?? m.water_temperature_c;
      const precipMm = m.precipitation_mm;

      const parts: string[] = [];
      if (tempC != null) parts.push(`${Math.round(tempC)}°C`);
      if (precipMm != null && precipMm > 0) parts.push(`${precipMm.toFixed(1)}mm precip`);

      return {
        summary: parts.length ? parts.join(", ") : "Conditions from nearest sensor",
        tempC,
        precipMm,
        sensorId: sensor.sensor_id,
        provenance: `Planetary / ${sensor.name ?? sensor.sensor_id}`,
      };
    } catch {
      return undefined;
    }
  }
}

export const planetaryClient = new PlanetaryClient({
  apiKey: process.env.PLANETARY_API_KEY,
  apiBase: process.env.PLANETARY_API_BASE,
});
