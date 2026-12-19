# Are.na integration

Tiny Seasons publishes each kō as a block on an Are.na channel — one block per microseason (72 total per year).

## Channel layout

| Block field | Content |
|-------------|---------|
| Title | `{kanji} — {romaji}` |
| Description | Vibe headline + body + weather footnote |
| Image | Generated illustration via `ImageGen` |
| Source | Link to web view `/season/{ko-id}` |

## Auth

Personal access token in env:

```
ARENA_ACCESS_TOKEN=
ARENA_CHANNEL_SLUG=tiny-seasons-2026
```

Are.na API v2: `https://api.are.na/v2/`

## Publisher flow

1. Resolve current kō via `SeasonResolver`
2. Generate vibe + image
3. POST block to channel (or update if block exists for kō id)
4. Store `arenaBlockId` in `SeasonMoment.media`

## CLI

```bash
ts arena push --channel tiny-seasons-2026
```

## Patterns from tiny-garden

Reuse rate-limit handling and block normalization from `tiny-garden/src/lib/arena.ts` when extending the publisher.

## Cron

Daily cron checks if kō changed; if so, publishes/updates the block for the new kō.
