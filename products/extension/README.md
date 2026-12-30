# Browser extension

Replaces the new tab with the season where you are, the weather, and a search box. The toolbar button shows the same thing in a popup.

```bash
npm run build                                        # talks to localhost:3172
TINY_SEASONS_API=https://your-host npm run build     # talks to your deploy
```

| Browser | Load it |
|---------|---------|
| Chrome | `chrome://extensions` → Developer mode → Load unpacked → `dist/chrome` |
| Firefox | `about:debugging` → This Firefox → Load Temporary Add-on → `dist/firefox/manifest.json` |
| Safari | `npm run build:safari` (needs Xcode), open the built app, then Safari → Settings → Extensions. Unsigned builds need Develop → Allow Unsigned Extensions |

Chrome and Firefox search with your default engine. Safari doesn't let extensions do that, so there you choose one in the settings (DuckDuckGo to begin with).

The place comes from the settings panel, or from the API's estimate if you leave it empty. Everything is stored in the browser.
