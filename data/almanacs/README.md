# Almanacs

One generated file per metro, `{metro-id}.json`: 72 local microseasons in the
[region catalog](../../schema/region-catalog.schema.json) shape. Commit these so
each metro is generated once and ships with the deploy. Set `reviewed` to `true`
once someone who knows the place has checked it.

```bash
npm run almanac -- portland seattle
```

The claims most in need of a local reader are listed in [REVIEW.md](REVIEW.md).
