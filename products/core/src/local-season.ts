import type { MajorSeason } from "./types.js";

const TROPIC_LATITUDE = 23.44;
const KO_COUNT = 72;

const OPPOSITE: Record<MajorSeason, MajorSeason> = {
  spring: "autumn",
  summer: "winter",
  autumn: "spring",
  winter: "summer",
};

/**
 * The kō calendar's four seasons assume the northern mid-latitudes. South of
 * the tropics they invert; within the tropics they don't apply.
 */
export function localMajorSeason(koSeason: MajorSeason, lat: number): MajorSeason | null {
  if (Math.abs(lat) < TROPIC_LATITUDE) return null;
  return lat < 0 ? OPPOSITE[koSeason] : koSeason;
}

export interface SeasonPalette {
  light: { bg: string; ink: string; accent: string };
  dark: { bg: string; ink: string; accent: string };
}

/** Plum and pale blue, carried over from the original microseasons site. */
const INK = { light: "#482231", dark: "#c7deed" };

/** Eight grounds through the year, starting at Risshun; slots interpolate between them. */
const ANCHORS: Array<{ bg: string; accent: string; darkBg: string; darkAccent: string }> = [
  { bg: "#cfe3da", accent: "#2b5f48", darkBg: "#1d3a33", darkAccent: "#a9dcc2" }, // first thaw
  { bg: "#f3cdd6", accent: "#8a1f47", darkBg: "#4a1c30", darkAccent: "#f5b3c6" }, // blossom
  { bg: "#cfe6a8", accent: "#2f5a1c", darkBg: "#25401b", darkAccent: "#c4e596" }, // new leaf
  { bg: "#a9d8d3", accent: "#0b4f58", darkBg: "#0f3b42", darkAccent: "#92dcd8" }, // early rain
  { bg: "#ffd76e", accent: "#7d3a00", darkBg: "#4d3208", darkAccent: "#ffd76e" }, // high heat
  { bg: "#ecc673", accent: "#6e3c08", darkBg: "#45300f", darkAccent: "#f0cb7e" }, // ripening
  { bg: "#f6b896", accent: "#7a2410", darkBg: "#51210f", darkAccent: "#ffb890" }, // turning leaf
  { bg: "#c7deed", accent: "#2a4a86", darkBg: "#482231", darkAccent: "#ffd0dc" }, // deep cold
];

export type SeasonArt = "hill" | "figure" | "reeds" | "fish" | "tree";

/** Position in the local year, 0–71, where 0 is the first thaw on either side of the equator. */
function localSlot(koId: number, lat: number): number {
  return (koId - 1 + (lat < 0 ? KO_COUNT / 2 : 0)) % KO_COUNT;
}

/** Ink drawings from the original site, spread across the year until there are more. */
export function seasonArt(koId: number, lat: number): SeasonArt {
  const slot = localSlot(koId, lat);
  if (slot < 12) return "hill";
  if (slot < 18) return "figure";
  if (slot < 45) return "reeds";
  if (slot < 54) return "fish";
  return "tree";
}

function mix(a: string, b: string, t: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  return (
    "#" +
    [0, 1, 2]
      .map((i) => Math.round(channel(a, i) + (channel(b, i) - channel(a, i)) * t))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
  );
}

/** One palette per slot so every surface (web, extension, macOS) agrees on color. */
export function seasonPalette(koId: number, lat: number): SeasonPalette {
  const position = (localSlot(koId, lat) / KO_COUNT) * ANCHORS.length;
  const from = ANCHORS[Math.floor(position)]!;
  const to = ANCHORS[(Math.floor(position) + 1) % ANCHORS.length]!;
  const t = position % 1;
  return {
    light: { bg: mix(from.bg, to.bg, t), ink: INK.light, accent: mix(from.accent, to.accent, t) },
    dark: {
      bg: mix(from.darkBg, to.darkBg, t),
      ink: INK.dark,
      accent: mix(from.darkAccent, to.darkAccent, t),
    },
  };
}
