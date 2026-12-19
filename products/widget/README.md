# iOS Widget

WidgetKit shell for Tiny Seasons — glanceable kō + weather (Not Boring–style).

## API contract

Widget calls:

```
GET /api/season?lat={lat}&lon={lon}&weather=true
```

Display fields:

| Field | Widget UI |
|-------|-----------|
| `ko.kanji` | Large primary text |
| `ko.romaji` | Subtitle |
| `vibe.headline` | One-line mood |
| `weather.summary` | Footer co-star |
| `ko.id` / `72` | Progress hint |

## Widget timeline

- Refresh on kō change (check daily at local midnight)
- Background refresh via `WidgetCenter.reloadTimelines`

## Implementation notes

Native SwiftUI project not included in this repo — use this API contract when building WidgetKit target in Xcode.

Example timeline entry payload shape matches `SeasonMoment` from `@tiny-seasons/core`.
