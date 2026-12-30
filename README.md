# Tiny Seasons

Japan divides the year into 72 microseasons (kō, 候), each about five days long and named for something you could step outside and notice. Tiny Seasons writes the equivalent for other cities, sets it beside the current weather, and puts it where you'll see it: an API, a web page, a browser new tab, and the Mac menu bar.

It is the successor to [microseasons](https://github.com/tiny-factories/microseasons).

## Quick start

```bash
npm install
npm run products:build
npm run dev              # http://localhost:3172
```

No keys are needed. Weather comes from Open-Meteo, and the 50 largest metros already have their seasons in `data/`.

## API

```
GET /api/v1/widget?place=lagos          compact: season, weather, colours
GET /api/v1/season?lat=6.5&lon=3.4      the full SeasonMoment
GET /api/v1/almanac?city=lagos          the last year, all 72 seasons with their weather
GET /api/v1/calendar?city=lagos         subscribable .ics feed
GET /api/v1/cities                      every metro we know
```

Any place snaps to its nearest major metro. Details in [docs/API.md](docs/API.md).

## Where seasons come from

1. A request resolves to one of about 180 metros. Metros in Japan use the traditional calendar.
2. If `data/almanacs/{metro}.json` exists, it's served from there.
3. Otherwise, with `ALMANAC_GENERATION=true`, Claude writes 72 local seasons from ten years of daily weather. That happens once, in the background; until it's done the API returns Japan's season and says so.

To write some ahead of time:

```bash
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm run almanac -- portland seattle
```

Generated seasons are drafts. Each file has a `reviewed` flag to flip once someone who knows the place has read it.

## Project layout

| Path | Purpose |
|------|---------|
| `src/` | Next.js app: the public API and the web page |
| `schema/` | Kō catalog, sekki, biomes, metros, JSON Schemas |
| `data/` | Written almanacs and a year of observed weather per metro |
| `products/core/` | `@tiny-seasons/core`: calendar, metros, weather, almanac prompt |
| `products/extension/` | New tab and toolbar popup for Chrome, Firefox and Safari |
| `products/macos/` | Menu bar app and desktop widget |
| `products/cli/` | `ts` command-line client |
| `products/watcher/`, `arena-publisher/`, `bluesky-bot/`, `screensaver/`, `widget/` | Integrations |

## Scripts

| Command | What it does |
|---------|--------------|
| `npm test` | Core, app and extension tests |
| `npm run almanac -- <id>…` | Write almanacs with Claude (`--prompt` prints the prompt for free) |
| `npm run history` | Refresh the committed year of weather |
| `npm --prefix products/extension run build` | Build the extension for each browser |
| `npm run cli:start -- today` | Today's kō in the terminal |

## Environment

Everything is optional. Copy `.env.local.example` to `.env.local` and fill in what you use.

## Docs

- [API](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Roadmap](docs/ROADMAP.md)
- [Planetary integration](docs/integrations/planetary.md)
- [Are.na integration](docs/integrations/arena.md)
