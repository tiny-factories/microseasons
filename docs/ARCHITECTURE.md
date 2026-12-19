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
    Weather[PlanetaryClient]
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
  end

  KoDB --> Resolver
  Loc --> Resolver
  Date --> Resolver
  Loc --> Weather
  Resolver --> Localizer
  Weather --> Localizer
  Phenology --> Localizer
  Localizer --> Vibe
  Vibe --> Image
  Localizer --> CLI
  Localizer --> API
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
- Biome detection: lat/lon → nearest biome polygon (simplified bounding boxes in Phase 1)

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
- Child products run as cron handlers or standalone Node scripts
