# Weather history

One file per metro, `{metro-id}.json`: observed weather for each of the last
year's microseasons, keyed by the season's start date. The 50 largest metros in
[`largest.json`](../../schema/cities/largest.json) are committed. Files more than
two weeks behind are topped up live from Open-Meteo, so refreshing them is an
optimization rather than a chore:

```bash
npm run history              # all 50, a few minutes
npm run history -- lagos     # just one
```
