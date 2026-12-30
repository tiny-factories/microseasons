import { listCities } from "@tiny-seasons/core";
import { formatDay } from "@/components/format";
import { SeasonExplorer } from "@/components/SeasonExplorer";
import { getSeasonMoment, getYear, SeasonRequestError, toGlance } from "@/lib/season-service";

export const maxDuration = 300;

async function loadMoment(place: string) {
  try {
    return { moment: await getSeasonMoment({ place }), notFound: false };
  } catch (error) {
    if (!(error instanceof SeasonRequestError)) throw error;
    return { moment: await getSeasonMoment({ place: "tokyo" }), notFound: true };
  }
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ place?: string; city?: string }>;
}) {
  const params = await searchParams;
  const place = params.place?.trim() || params.city?.trim() || "tokyo";
  const { moment, notFound } = await loadMoment(place);
  const now = toGlance(moment);
  const { seasons } = await getYear({ city: moment.metro.id, date: moment.date });

  const { name: metro } = moment.metro;
  const isJapan = moment.almanac.status === "canonical";
  const aside = now.isLocal
    ? null
    : now.almanacStatus === "generating"
      ? `Writing ${metro}'s own seasons now. Until they're ready, this is Japan's. Reload in a couple of minutes.`
      : `${metro} doesn't have its own seasons yet, so this is Japan's.`;

  return (
    <SeasonExplorer
      key={`${moment.metro.id}-${moment.date}`}
      now={now}
      year={seasons}
      aside={aside}
      header={
        <>
          <form className="place" action="/">
            <label htmlFor="place">Place</label>
            <input
              id="place"
              name="place"
              key={now.place}
              defaultValue={now.place}
              list="metros"
              autoComplete="off"
              required
            />
            <datalist id="metros">
              {listCities().map((c) => (
                <option key={c.id} value={`${c.name}, ${c.country}`} />
              ))}
            </datalist>
            <button type="submit">Go</button>
          </form>
          {notFound && (
            <p role="status">
              We couldn&rsquo;t look up &ldquo;{place}&rdquo;, so this is Tokyo. Try a nearby city.
            </p>
          )}
        </>
      }
    >
      <section className="year" aria-labelledby="year-title">
        <h2 id="year-title">
          {now.isLocal && !isJapan ? `The year in ${metro}, beside Japan's` : "The year in Japan"}
        </h2>
        <ol>
          {seasons.map((s) => (
            <li key={s.id} aria-current={s.id === now.koId ? "date" : undefined}>
              <time dateTime={s.startDate}>{formatDay(s.startDate)}</time>
              {s.isLocal && !isJapan && <strong>{s.name}</strong>}
              <span>
                <span lang="ja">{s.japan.kanji}</span> {s.japan.english}
              </span>
            </li>
          ))}
        </ol>
        <p className="credit">
          <a href={`/api/v1/calendar?city=${moment.metro.id}`}>Add these seasons to your calendar</a>.
          Weather from <a href="https://open-meteo.com/">Open-Meteo</a>.
        </p>
      </section>
    </SeasonExplorer>
  );
}
