# Planetary Software integration

Tiny Seasons uses [Planetary Software](https://planetary.software) for live weather and historical climate data.

## Endpoint

```
POST https://api.planetary.software/api/v1/atlas/mcp
Header: x-api-key: $PLANETARY_API_KEY
```

JSON-RPC 2.0: `tools/list`, `tools/call`.

## Tools used

### describe_atlas

Coverage check — sensor counts by service (`ndbc`, `ghcn`), data types.

### search_sensors

Find nearest stations for a location:

```json
{
  "latitude": 35.68,
  "longitude": 139.69,
  "radius_km": 50,
  "data_types": ["air_temperature_c", "precipitation_mm"],
  "limit": 5
}
```

### get_readings (latest)

Current conditions for vibe + weather co-star:

```json
{
  "sensor_id": "...",
  "mode": "latest"
}
```

### get_readings (historical aggregates)

Phase 3 phenology — daily averages for seasonal learning:

```json
{
  "sensor_id": "...",
  "since": "2020-01-01",
  "until": "2025-12-31",
  "aggregate": {
    "interval": "1 day",
    "function": "avg",
    "parameter": "air_temperature_c"
  }
}
```

Raw series limited to ~90 days; use `aggregate` for multi-year history.

## Client usage

```typescript
import { PlanetaryClient } from "@tiny-seasons/core";

const client = new PlanetaryClient({
  apiKey: process.env.PLANETARY_API_KEY!,
});

const weather = await client.getWeatherForLocation(35.68, 139.69);
```

## Attribution

GHCN and NDBC are government sources. Include sensor provenance in `weather.provenance`.

## Env

```
PLANETARY_API_KEY=
PLANETARY_API_BASE=https://api.planetary.software
```

Phase 1 works without a key — weather field is omitted from `SeasonMoment`.
