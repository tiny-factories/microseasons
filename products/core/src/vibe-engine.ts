import type { LocalizedKo } from "./localizer.js";
import type { Energy, KoCatalogEntry, RegionSeasonEntry, SeasonMoment } from "./types.js";

const ENERGY_HEADLINES: Record<Energy, string[]> = {
  turn: [
    "Something is shifting — lean into the turn.",
    "The season pivots; move with it, not against it.",
    "A hinge moment. Notice what's changing.",
  ],
  build: [
    "Growth energy is up — start something small.",
    "Plant a flag today. Momentum favors builders.",
    "The world is waking up. Match its pace.",
  ],
  harvest: [
    "Gather what you've grown — literal or otherwise.",
    "Peak moment. Take stock and savor.",
    "Ripeness everywhere. Don't let it pass unnoticed.",
  ],
  rest: [
    "Permission to slow down — the earth is resting too.",
    "Stillness is the assignment today.",
    "Hibernate your ambitions. Restore first.",
  ],
  wait: [
    "Not yet — but soon. Hold the line.",
    "Patience season. Watch the horizon.",
    "Linger in the in-between. Something is brewing.",
  ],
};

function pickHeadline(energy: Energy, koId: number): string {
  const options = ENERGY_HEADLINES[energy];
  return options[koId % options.length]!;
}

function weatherClause(
  weather?: SeasonMoment["weather"],
  local?: LocalizedKo
): string {
  if (weather?.tempC != null) {
    const cue = local?.localWeatherCue ? ` ${local.localWeatherCue}.` : "";
    return ` Out there: ${weather.summary}.${cue}`;
  }
  if (weather?.summary) return ` Out there: ${weather.summary}.`;
  return "";
}

/** What to look for: the written notice, or the season's phenomena when there is none. */
export function seasonNotice(season: RegionSeasonEntry): string {
  return season.notice ?? `Around now: ${season.phenomena.join(", ")}.`;
}

export class VibeEngine {
  generate(
    ko: KoCatalogEntry,
    local: LocalizedKo,
    weather?: SeasonMoment["weather"],
    region?: RegionSeasonEntry
  ): SeasonMoment["vibe"] {
    const energy = region?.energy ?? ko.energyDefault;
    const headline = pickHeadline(energy, ko.id);
    const phenomenon = local.phenomena[0] ?? ko.english.toLowerCase();
    const flora = local.localFlora?.[0];
    const fauna = local.localFauna?.[0];

    if (region) {
      const notice = seasonNotice(region);
      return { headline, body: notice + weatherClause(weather, local), energy };
    }

    let body = `We are in ${ko.romaji} — ${ko.english.toLowerCase()}.`;
    if (flora || fauna) {
      const localBits = [flora, fauna].filter(Boolean).join(" and ");
      body += ` Locally: ${localBits} mark this moment.`;
    } else {
      body += ` Watch for ${phenomenon}.`;
    }
    body += weatherClause(weather, local);

    return { headline, body, energy };
  }
}

export const vibeEngine = new VibeEngine();
