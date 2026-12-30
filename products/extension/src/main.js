import {
  describePast,
  fetchGlance,
  fetchYear,
  formatDates,
  formatTemp,
  getPlace,
  readCache,
  setPlace,
} from "./season.js";
import { FALLBACK_ENGINES, getEngine, go, setEngine, usesDefaultEngine } from "./search.js";

const GENERATING_RETRY_MS = 45_000;
const GENERATING_MAX_RETRIES = 6;

const $ = (id) => document.getElementById(id);

let current = null;
let year = null;

function buildRuler(total, now, selected) {
  $("ruler").replaceChildren(
    ...Array.from({ length: total }, (_, i) => {
      const tick = document.createElement("li");
      if (i + 1 === now) tick.dataset.now = "";
      if (i + 1 === selected) tick.dataset.selected = "";
      return tick;
    })
  );
}

/** Draws one season: today's, or one scrubbed to from the last year. */
function show({ palette, art, name, notice, japan, dates, weather, id }) {
  for (const scheme of ["light", "dark"]) {
    for (const [key, value] of Object.entries(palette[scheme])) {
      document.documentElement.style.setProperty(`--${key}-${scheme}`, value);
    }
  }
  $("name").textContent = name;
  $("notice").textContent = notice;
  $("art").src = `art/${art}.jpg`;
  $("art").hidden = false;
  $("kanji").textContent = japan.kanji;
  $("kanji").title = `${japan.romaji}: ${japan.english}`;
  $("dates").textContent = dates;
  $("weather").textContent = weather;
  $("today").hidden = id === current.koId;
  $("scrub").value = id;
  $("scrub").setAttribute("aria-valuetext", `${dates}: ${name}`);
  buildRuler(current.koTotal, current.koId, id);
}

function showToday() {
  const data = current;
  show({
    ...data,
    id: data.koId,
    japan: data,
    dates: formatDates(data.startDate, data.endDate),
    weather:
      data.tempC == null ? "" : [data.condition, formatTemp(data.tempC)].filter(Boolean).join(", "),
  });
}

function scrubTo(id) {
  const past = year?.[id - 1];
  if (id === current.koId || !past) return showToday();
  show({
    ...past,
    dates: `${formatDates(past.startDate, past.endDate)}, ${past.startDate.slice(0, 4)}`,
    weather: describePast(past.weather),
  });
}

function render(data) {
  const isScrubbed = current?.metro.id === data.metro.id && Number($("scrub").value) !== current.koId;
  if (current?.metro.id !== data.metro.id) {
    year = null;
    $("scrub").disabled = true;
  }
  current = data;
  $("place-button").textContent = data.place;
  $("aside").textContent = data.isLocal
    ? ""
    : data.almanacStatus === "generating"
      ? `Writing ${data.metro.name}'s own seasons now. Until they're ready, this is Japan's.`
      : `${data.metro.name} doesn't have its own seasons yet, so this is Japan's.`;
  // A background refresh shouldn't pull someone out of last spring.
  if (!isScrubbed) showToday();
  fetchYear(data.metro.id, data.almanacStatus)
    .then((seasons) => {
      if (current.metro.id !== data.metro.id) return;
      year = seasons;
      $("scrub").disabled = false;
    })
    // Scrubbing is a bonus; without it the page still shows today.
    .catch((error) => console.warn(error));
}

function showError(error) {
  $("status").textContent =
    error.status === 404
      ? "We couldn't find that place. Try a nearby city."
      : "Couldn't reach Tiny Seasons. Search still works, and the season will update when you're back online.";
}

let refreshId = 0;

async function refresh(retries = GENERATING_MAX_RETRIES) {
  const id = ++refreshId;
  try {
    const data = await fetchGlance(getPlace());
    if (id !== refreshId) return;
    $("status").textContent = "";
    render(data);
    if (data.almanacStatus === "generating" && retries > 0) {
      setTimeout(() => id === refreshId && refresh(retries - 1), GENERATING_RETRY_MS);
    }
  } catch (error) {
    if (id === refreshId) showError(error);
  }
}

async function choosePlace(place) {
  const previous = getPlace();
  $("status").textContent = "Finding your season…";
  try {
    const data = await fetchGlance(place);
    refreshId++;
    setPlace(place);
    $("status").textContent = "";
    render(data);
    $("settings").close();
    if (data.almanacStatus === "generating") refresh();
  } catch (error) {
    setPlace(previous);
    showError(error);
    $("place-status").textContent = $("status").textContent;
  }
}

function setUpSettings() {
  const dialog = $("settings");
  $("place-button").addEventListener("click", () => {
    $("place-status").textContent = "";
    $("place-input").value = getPlace()?.name ?? "";
    dialog.showModal();
  });
  $("settings-close").addEventListener("click", () => dialog.close());

  $("place-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const name = $("place-input").value.trim();
    if (name) choosePlace({ name });
  });

  $("locate").addEventListener("click", () => {
    $("place-status").textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(
      // One decimal (~10 km) is enough to pick a metro and its weather.
      ({ coords }) =>
        choosePlace({ lat: +coords.latitude.toFixed(1), lon: +coords.longitude.toFixed(1) }),
      () => ($("place-status").textContent = "Location isn't available. Type a city instead."),
      { maximumAge: 3_600_000, timeout: 10_000 }
    );
  });

  if (!usesDefaultEngine() && $("engine")) {
    $("engine").replaceChildren(
      ...Object.entries(FALLBACK_ENGINES).map(([id, { label }]) => new Option(label, id))
    );
    $("engine").value = getEngine();
    $("engine").addEventListener("change", (event) => setEngine(event.target.value));
    $("engine-field").hidden = false;
  }
}

$("search")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("query").value;
  if (text.trim()) go(text);
});

$("scrub").addEventListener("input", (event) => scrubTo(Number(event.target.value)));
$("today").addEventListener("click", showToday);

setUpSettings();
const cached = readCache(getPlace());
if (cached) render(cached.data);
if (!cached?.fresh) refresh();
