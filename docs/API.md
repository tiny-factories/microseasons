# API

Public, read-only JSON over GET, open to any origin. No key. Paths also work without `/v1`.

## Choosing a place

`season`, `widget` and `almanac` accept one of:

| Parameter | Example | Notes |
|-----------|---------|-------|
| `city` or `place` | `lagos`, `Portland, Maine` | A metro id, or any place name |
| `lat` and `lon` | `6.52`, `3.38` | Rounded to about 1 km |
| neither | | The caller's approximate location on Vercel, otherwise Tokyo |

The season always belongs to the nearest major metro, returned as `metro` with its `distanceKm`. `approximate` is true beyond 250 km. Weather is for the place itself.

Pass `date=YYYY-MM-DD` with the caller's own date; without it, today is estimated from longitude.

## `GET /api/v1/widget`

What small surfaces need, flat:

| Field | Meaning |
|-------|---------|
| `name`, `notice` | The season and what to look for |
| `isLocal` | False when a place outside Japan is showing Japan's season |
| `almanacStatus` | `ready`, `canonical` (Japan), `generating`, or `unavailable` |
| `startDate`, `endDate` | Inclusive |
| `koId`, `koTotal` | Position in the 72 |
| `kanji`, `romaji`, `english` | Japan's kō for the same days |
| `palette`, `art` | Light and dark colours, and which drawing goes with them |
| `weather`, `condition`, `tempC` | Current weather as a sentence and in parts; null if unavailable. `weather=false` skips it |

When the status is `generating`, ask again in a minute or two.

## `GET /api/v1/season`

The full [`SeasonMoment`](../schema/season-moment.schema.json) plus `metro` and `almanac.status`.

## `GET /api/v1/almanac`

The metro's 72 seasons as they last occurred, oldest first, each with its dates, local name, Japan's name, and the weather observed (`highC`, `lowC`, `wetDays`, `snowDays`, out of `days` recorded). `generator` names the model that wrote them; `reviewed` says whether a person has checked them.

## `GET /api/v1/calendar?city=`

An `.ics` feed of this cycle and the next. Takes metro ids and names only.

## `GET /api/v1/cities`

Every metro, grouped by continent.

## `GET /api/microseasons`

The original microseasons endpoint: 24 sekki with their kō as `subDivisions`, same field names, now complete and dated for the current cycle. `imageUrl`, `soundUrl` and `quote` held placeholders and are gone. `/api/calender` still works as an alias of `calendar`.

## Errors

`{ "error": "…" }` with 400 (bad coordinates or date), 404 (unknown place) or 503 (place lookup down).
