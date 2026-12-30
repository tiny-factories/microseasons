/** Writes dist/{chrome,firefox,safari}. Usage: TINY_SEASONS_API=https://… node scripts/build.mjs */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Per-browser differences from the shared manifest. */
export function manifestFor(browser, base) {
  const manifest = structuredClone(base);
  if (browser === "firefox") {
    manifest.browser_specific_settings = {
      gecko: {
        id: "tiny-seasons@tinyfactories.space",
        strict_min_version: "142.0",
        data_collection_permissions: { required: ["locationInfo"] },
      },
    };
  }
  if (browser === "chrome") manifest.minimum_chrome_version = "105";
  // Safari has no search API; the page falls back to a chosen engine.
  if (browser === "safari") delete manifest.permissions;
  return manifest;
}

export function build(api = process.env.TINY_SEASONS_API) {
  const base = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  for (const browser of ["chrome", "firefox", "safari"]) {
    const out = path.join(root, "dist", browser);
    fs.rmSync(out, { recursive: true, force: true });
    fs.cpSync(path.join(root, "src"), out, { recursive: true });
    fs.cpSync(path.join(root, "../../public/art"), path.join(out, "art"), { recursive: true });
    fs.writeFileSync(
      path.join(out, "manifest.json"),
      JSON.stringify(manifestFor(browser, base), null, 2) + "\n"
    );
    if (api) {
      const { origin } = new URL(api);
      fs.writeFileSync(path.join(out, "config.js"), `export const API_BASE = ${JSON.stringify(origin)};\n`);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  build();
  console.log(`Built dist/chrome, dist/firefox, dist/safari (API: ${process.env.TINY_SEASONS_API ?? "http://localhost:3172"})`);
}
