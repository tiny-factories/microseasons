# Tiny Seasons

A daily microseason companion: Japan’s 72 kō (候), localized to your place, blended with live weather from [Planetary Software](https://planetary.software), and expressed through CLI, API, Are.na channels, and child apps.

## Quick start

```bash
npm install
npm run core:build
npm run dev
```

```bash
# CLI (after build)
npm run cli:build
npm run cli:start -- today
npm run cli:start -- today --lat 45.5 --lon -122.6 --json
npm run cli:start -- diff
```

## API

```
GET /api/season?city=sydney
GET /api/season?place=lagos
GET /api/cities
```

Returns a `SeasonMoment` JSON object — see [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Project layout

| Path | Purpose |
|------|---------|
| `schema/` | Canonical kō catalog, sekki, biomes, JSON Schema |
| `products/core/` | `@tiny-seasons/core` — resolver, vibe, weather, phenology |
| `products/cli/` | `ts` command-line client |
| `products/watcher/` | Daily Japan kō change → SMS |
| `products/arena-publisher/` | Are.na channel blocks + images |
| `products/bluesky-bot/` | Daily Bluesky posts |
| `products/screensaver/` | Web screensaver |
| `products/widget/` | iOS widget API contract |
| `src/` | Next.js App Router (API + web) |
| `docs/` | Roadmap, architecture, integration guides |

## Docs

- [Roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Planetary integration](docs/integrations/planetary.md)
- [Are.na integration](docs/integrations/arena.md)

## Environment

Copy `.env.local.example` to `.env.local` and fill in keys as needed. Phase 1 works without API keys (template vibes, no weather).
