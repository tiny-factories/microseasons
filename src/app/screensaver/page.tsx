import { getSeasonMoment } from "@/lib/season-service";

export default async function ScreensaverPage({
  searchParams,
}: {
  searchParams: Promise<{ lat?: string; lon?: string }>;
}) {
  const params = await searchParams;
  const lat = params.lat ? Number(params.lat) : 35.6762;
  const lon = params.lon ? Number(params.lon) : 139.6503;
  const moment = await getSeasonMoment({ lat, lon, includeWeather: true });

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "#0f0e0d",
        color: "#f5f0e8",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: "2rem",
        fontFamily: "Georgia, serif",
      }}
    >
      <div>
        <p style={{ letterSpacing: "0.3em", textTransform: "uppercase", opacity: 0.5, fontSize: "0.85rem" }}>
          {moment.ko.majorSeason} · {moment.ko.sekki.romaji}
        </p>
        <h1 style={{ fontSize: "clamp(4rem, 12vw, 9rem)", fontWeight: 300, marginTop: "1.5rem" }}>
          {moment.ko.kanji}
        </h1>
        <p style={{ fontSize: "1.25rem", opacity: 0.6, fontStyle: "italic" }}>{moment.ko.romaji}</p>
        <p style={{ fontSize: "1.5rem", marginTop: "2.5rem", maxWidth: "32rem" }}>{moment.vibe.headline}</p>
        {moment.weather && (
          <p style={{ marginTop: "1.5rem", opacity: 0.45 }}>{moment.weather.summary}</p>
        )}
        <p style={{ position: "fixed", bottom: "1.5rem", left: 0, right: 0, opacity: 0.3, fontSize: "0.75rem" }}>
          Kō {moment.ko.id}/72 · {moment.ko.startDate} – {moment.ko.endDate}
        </p>
      </div>
    </main>
  );
}
