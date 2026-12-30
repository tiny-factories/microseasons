import path from "node:path";
import { after } from "next/server";
import type { City } from "@tiny-seasons/core";
import { createAlmanacGenerator } from "./generate.ts";
import { AlmanacService, type AlmanacLookup } from "./service.ts";
import { FileAlmanacStore } from "./store.ts";

export const ALMANAC_DIR = path.join(process.cwd(), "data", "almanacs");

/**
 * Off by default because each new metro is a paid model call. Vercel's disk is
 * read-only, so generated almanacs could not be kept there; deploys serve the
 * committed files until a hosted store is added.
 */
function canGenerate(): boolean {
  return process.env.ALMANAC_GENERATION === "true" && !process.env.VERCEL;
}

const service = new AlmanacService({
  store: new FileAlmanacStore(ALMANAC_DIR),
  generate: createAlmanacGenerator(),
  canGenerate,
});

export function lookupAlmanac(city: City): Promise<AlmanacLookup> {
  return service.lookup(city, (work) => after(() => work));
}
