import type { SeasonMoment } from "@tiny-seasons/core";

interface BlueskySession {
  accessJwt: string;
  did: string;
}

async function createSession(): Promise<BlueskySession> {
  const handle = process.env.BLUESKY_HANDLE;
  const password = process.env.BLUESKY_APP_PASSWORD;
  if (!handle || !password) throw new Error("BLUESKY_HANDLE and BLUESKY_APP_PASSWORD required");

  const res = await fetch("https://bsky.social/xrpc/com.atproto.server.createSession", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: handle, password }),
  });

  if (!res.ok) throw new Error(`Bluesky session failed: ${await res.text()}`);
  const data = (await res.json()) as { accessJwt: string; did: string };
  return data;
}

function formatPost(moment: SeasonMoment): string {
  const lines = [
    `${moment.ko.kanji}`,
    `${moment.ko.romaji}`,
    "",
    moment.vibe.headline,
  ];
  if (moment.weather) lines.push(moment.weather.summary);
  lines.push("", `#microseason #kō #tinyseasons`);
  return lines.join("\n").slice(0, 300);
}

export async function postToBluesky(moment: SeasonMoment) {
  const session = await createSession();
  const text = formatPost(moment);

  const res = await fetch("https://bsky.social/xrpc/com.atproto.repo.createRecord", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.accessJwt}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      repo: session.did,
      collection: "app.bsky.feed.post",
      record: {
        $type: "app.bsky.feed.post",
        text,
        createdAt: new Date().toISOString(),
      },
    }),
  });

  if (!res.ok) throw new Error(`Bluesky post failed: ${await res.text()}`);
  return { posted: true, text };
}
