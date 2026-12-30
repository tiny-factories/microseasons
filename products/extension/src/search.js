/** Only Safari needs this: it has no API for the user's default engine. */
export const FALLBACK_ENGINES = {
  duckduckgo: { label: "DuckDuckGo", url: "https://duckduckgo.com/?q=" },
  google: { label: "Google", url: "https://www.google.com/search?q=" },
  bing: { label: "Bing", url: "https://www.bing.com/search?q=" },
  ecosia: { label: "Ecosia", url: "https://www.ecosia.org/search?q=" },
  kagi: { label: "Kagi", url: "https://kagi.com/search?q=" },
};

const ENGINE_KEY = "engine";
const searchApi = () => globalThis.browser?.search ?? globalThis.chrome?.search;

export const usesDefaultEngine = () => Boolean(searchApi()?.query);
export const getEngine = () => FALLBACK_ENGINES[localStorage.getItem(ENGINE_KEY)] ? localStorage.getItem(ENGINE_KEY) : "duckduckgo";
export const setEngine = (id) => localStorage.setItem(ENGINE_KEY, id);

/** Returns a URL when the text is an address, or null when it's a search. */
export function toAddress(text) {
  const input = text.trim();
  if (/\s/.test(input)) return null;
  if (/^https?:\/\/\S+$/i.test(input)) return input;
  if (/^localhost(:\d+)?(\/|$)/i.test(input)) return `http://${input}`;
  if (/^([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#]|$)/i.test(input)) return `https://${input}`;
  return null;
}

export function go(text) {
  const address = toAddress(text);
  if (address) {
    location.assign(address);
  } else if (usesDefaultEngine()) {
    searchApi().query({ text: text.trim(), disposition: "CURRENT_TAB" });
  } else {
    location.assign(FALLBACK_ENGINES[getEngine()].url + encodeURIComponent(text.trim()));
  }
}
