# Architecture

## Overview

Tiny Seasons is a **schema-first monorepo**: shared data in `schema/`, logic in `products/core`, surfaces in `products/*` and Next.js API routes.

```mermaid
flowchart TB
  subgraph inputs [Inputs]
    KoDB[schema/ko catalog]
    Loc[lat/lon or place]
    Date[date]
  end

  subgraph core [products/core]
    Resolver[SeasonResolver]
    Localizer[Localizer]
    Almanac[MetroAlmanac]
    Weather[WeatherChain]
    Vibe[VibeEngine]
    Image[ImageGen]
    Phenology[PhenologyEngine]
  end

  subgraph outputs [Surfaces]
    CLI[products/cli]
    API[Next.js /api/season]
    Watcher[products/watcher]
    Arena[products/arena-publisher]
    Bsky[products/bluesky-bot]
    Screen[products/screensaver]
    Ext[products/extension]
    Mac[products/macos]
  end

  KoDB --> Resolver
  Loc --> Resolver
  Date --> Resolver
  Loc --> Weather
  Loc --> Almanac
  Almanac --> Localizer
  Resolver --> Localizer
  Weather --> Localizer
  Phenology --> Localizer
  Localizer --> Vibe
  Vibe --> Image
  Localizer --> CLI
  Localizer --> API
  API --> Ext
  API --> Mac
```

## SeasonMoment contract

Every surface consumes one `SeasonMoment` object. JSON Schema: [`schema/season-moment.schema.json`](../schema/season-moment.schema.json).

| Field | Purpose |
|-------|---------|
| `ko` | Canonical Japan kō (id, kanji, romaji, english, sekki, dates) |
| `local` | Regional phenomena, biome, optional date offset |
| `vibe` | Headline, body, energy level |
| `weather` | Planetary sensor summary (optional) |
| `media` | Generated image, Are.na block id (optional) |

## Service boundaries

### SeasonResolver

- Input: `{ lat, lon, date }` or `{ placeName, date }`
- Reads `schema/ko/catalog.json`; kō dates are computed from the sun's apparent longitude (5° per kō, kō 1 at 315°), dated in JST — see `products/core/src/solar-terms.ts`
- Phase 2+: applies `dateOffsetDays` from phenology

### Localizer

- Maps kō phenomena to regional equivalents via `schema/biomes/{biome}.json`
- Uses the metro's almanac when there is one, then a curated `schema/regions` catalog in the same hemisphere, then the biome

### Metros

- `nearestMetro` maps any coordinates to one of ~180 entries in `schema/cities/catalog.json`. Seasons belong to metros, not coordinates, which caps how many almanacs can ever be generated.

### Almanacs

- 72 local seasons per metro, in the [region catalog](../schema/region-catalog.schema.json) shape, on the same solar slots as Japan's kō
- `buildAlmanacPrompt` turns daily weather history into a table of what each slot is actually like; `parseAlmanac` validates the reply
- `src/lib/almanac/service.ts` is a read-through cache: at most one generation per metro at a time, a ten-minute pause after a failure, and never a wait in the request
- `AlmanacStore` has one implementation, files in `data/almanacs/`. A hosted store (Blob, Postgres) slots in there, and is what production needs before `ALMANAC_GENERATION` can be on

### Weather

- `WeatherChain` tries providers in order: Planetary when it has a key, then Open-Meteo. Add a provider by implementing `WeatherProvider`
- Open-Meteo's free tier is for non-commercial use
- `data/history/` holds the last year for the 50 largest metros; other metros are fetched and cached for a day

### PlanetaryClient

- Wraps Atlas MCP: `search_sensors`, `get_readings`
- See [integrations/planetary.md](./integrations/planetary.md)

### VibeEngine

- Phase 1: template strings keyed by `energyDefault`
- Phase 2: LLM pass with weather context

### ImageGen

- Prompt template from kō + vibe + biome palette
- Provider interface (OpenAI default)

### Notifier

- Interface in core; Twilio implementation in `products/watcher`

## Auth

- **Cron routes:** Bearer `CRON_SECRET`
- **CLI → API:** optional `Authorization: Bearer` (future)
- **Are.na:** OAuth token in env

## Deployment

- Next.js on Vercel
- Cron: `vercel.json` → `/api/cron/daily` at 07:00 UTC
- Generated almanacs and history are read from disk, so `next.config.ts` traces `data/` into each function
- Child products run as cron handlers or standalone Node scripts
