"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import type { SeasonPalette, YearSeason } from "@tiny-seasons/core";
import { formatDay } from "./format";

const bothUnits = (tempC: number) => `${Math.round(tempC)}°C / ${Math.round((tempC * 9) / 5 + 32)}°F`;

function describePast({ weather }: YearSeason): string | null {
  if (!weather) return null;
  const { wetDays, snowDays, days } = weather;
  const falling =
    snowDays > 0 ? `snow on ${snowDays} of ${days} days` : wetDays > 0 ? `rain on ${wetDays} of ${days} days` : "dry";
  return `Highs near ${bothUnits(weather.highC)}, ${falling}`;
}

export interface SeasonNow {
  koId: number;
  name: string;
  notice: string;
  startDate: string;
  endDate: string;
  season: string | null;
  palette: SeasonPalette;
  art: string;
  kanji: string;
  romaji: string;
  english: string;
  condition: string | null;
  tempC: number | null;
}

/** Today's season, with a ruler that scrubs back through the last year. */
export function SeasonExplorer({
  now,
  year,
  aside,
  header,
  children,
}: {
  now: SeasonNow;
  year: YearSeason[];
  /** Shown under the season when the place is borrowing Japan's calendar. */
  aside: string | null;
  header: ReactNode;
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(now.koId);
  const isNow = selected === now.koId;
  const past = year[selected - 1]!;

  const { light, dark } = isNow ? now.palette : past.palette;
  const colors = {
    "--bg-light": light.bg,
    "--ink-light": light.ink,
    "--accent-light": light.accent,
    "--bg-dark": dark.bg,
    "--ink-dark": dark.ink,
    "--accent-dark": dark.accent,
  } as CSSProperties;

  const name = isNow ? now.name : past.name;
  const { startDate, endDate, season } = isNow ? now : past;
  const japan = isNow ? now : past.japan;
  const dates = `${formatDay(startDate)} to ${formatDay(endDate)}`;
  const weather = isNow
    ? now.tempC != null && [now.condition, bothUnits(now.tempC)].filter(Boolean).join(", ")
    : describePast(past);

  return (
    <div className="page" style={colors}>
      <main className="today">
        {header}
        <div className="season">
          <div>
            <h1>{name}</h1>
            <p className="notice">{isNow ? now.notice : past.notice}</p>
            {aside && <p className="aside">{aside}</p>}
          </div>
          <div className="plate">
            {/* eslint-disable-next-line @next/next/no-img-element -- blended ink art, already sized */}
            <img src={`/art/${isNow ? now.art : past.art}.jpg`} alt="" width={788} height={1100} />
            <p className="kanji" lang="ja" title={`${japan.romaji}: ${japan.english}`}>
              {japan.kanji}
            </p>
          </div>
        </div>

        <footer>
          <div className="scrubber">
            <ol className="ruler" aria-hidden="true">
              {year.map(({ id }) => (
                <li key={id} data-now={id === now.koId || undefined} data-selected={id === selected || undefined} />
              ))}
            </ol>
            <input
              type="range"
              min={1}
              max={year.length}
              value={selected}
              onChange={(event) => setSelected(Number(event.target.value))}
              aria-label="Season of the last year"
              aria-valuetext={`${dates}: ${name}`}
            />
          </div>
          <p className="facts">
            <span>
              {dates}
              {!isNow && `, ${startDate.slice(0, 4)}`}
            </span>
            {season && <span>{season}</span>}
            {weather && <span>{weather}</span>}
            {!isNow && (
              <button type="button" onClick={() => setSelected(now.koId)}>
                Back to today
              </button>
            )}
          </p>
        </footer>
      </main>
      {children}
    </div>
  );
}
