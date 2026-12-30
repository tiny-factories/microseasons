# Roadmap

## Vision

Tell anyone, anywhere, which ~5-day natural moment they’re in — starting from Japan’s 72 kō, adapted to local biomes and weather.

## Phases

### Phase 0 — Scaffold ✅

- Git, TypeScript, Next.js root
- `schema/ko/` catalog + astronomically computed kō dates (any year)
- Docs: architecture, integrations
- `@tiny-seasons/core` stub

### Phase 1 — Core engine + CLI

- `SeasonResolver` + `Localizer` (Japan + 2 biomes)
- `PlanetaryClient` (latest readings)
- `VibeEngine` v1 (templates)
- `GET /api/season`
- CLI: `ts today`, `ts diff`, `--json`

**Success:** `ts today` prints correct kō for any date; API returns valid `SeasonMoment`.

### Phase 2 — Watcher + imagery

- Vercel cron → Japan kō change → Twilio SMS
- `ImageGen` + `arena-publisher`
- Are.na channel with 72 blocks
- `VibeEngine` v2 (weather-aware)

**Success:** SMS on kō change; Are.na block updated with image + text.

### Phase 3 — Local phenology

- Planetary GHCN aggregates → `dateOffsetDays`
- Expand biomes to 6+
- Historical footnote (“on this day in past years”)

**Success:** Portland cherry-bloom kō shifts later vs Tokyo.

### Phase 3.5 — Seasons everywhere ✅

- Almanacs written by Claude for any major metro, once, on first request
- A year of seasons and weather for the 50 largest metros
- Public `/api/v1`, web page with a year you can scrub through
- New tab extension for Chrome, Firefox and Safari; macOS menu bar app and widget

**Next:** a hosted almanac store, local readers to review the drafts, store listings and signing.

### Phase 4 — Child apps

- Bluesky bot (daily post)
- Web/macOS screensaver
- iOS widget

## Open questions

- SMS provider: Twilio (default) vs Pushover vs iMessage automation
- Image gen provider + style bible
- Public vs private Are.na channels
- Publish `@tiny-seasons/core` to npm?

## Success metrics

| Metric | Target |
|--------|--------|
| Kō resolution accuracy | 100% match NAOJ dates for Japan |
| API latency (no weather) | < 50ms |
| API latency (with Planetary) | < 2s |
| Watcher reliability | Daily cron, zero missed kō transitions |
