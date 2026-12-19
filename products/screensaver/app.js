const params = new URLSearchParams(location.search);
const lat = params.get("lat") ?? "35.6762";
const lon = params.get("lon") ?? "139.6503";
const apiBase = params.get("api") ?? "";

async function load() {
  const url = `${apiBase}/api/season?lat=${lat}&lon=${lon}`;
  const res = await fetch(url);
  const m = await res.json();

  document.querySelector(".season-label").textContent =
    `${m.ko.majorSeason} · ${m.ko.sekki.romaji}`;
  document.querySelector(".kanji").textContent = m.ko.kanji;
  document.querySelector(".romaji").textContent = m.ko.romaji;
  document.querySelector(".headline").textContent = m.vibe.headline;
  document.querySelector(".weather").textContent = m.weather?.summary ?? "";
  document.querySelector(".meta").textContent =
    `Kō ${m.ko.id}/72 · ${m.ko.startDate} – ${m.ko.endDate}`;
}

load();
setInterval(load, 15 * 60 * 1000);
