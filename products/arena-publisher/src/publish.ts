import type { SeasonMoment } from "@tiny-seasons/core";

const ARENA_API = "https://api.are.na/v2";

export interface ArenaPublishOptions {
  imagePrompt?: string;
  imageUrl?: string;
  channelSlug?: string;
}

export interface ArenaPublishResult {
  blockId?: string;
  channelSlug: string;
  created: boolean;
}

async function arenaFetch(path: string, init: RequestInit = {}) {
  const token = process.env.ARENA_ACCESS_TOKEN;
  if (!token) throw new Error("ARENA_ACCESS_TOKEN not set");

  const res = await fetch(`${ARENA_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
  });

  if (!res.ok) {
    throw new Error(`Are.na API ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

export async function publishToArena(
  moment: SeasonMoment,
  options: ArenaPublishOptions = {}
): Promise<ArenaPublishResult> {
  const channelSlug =
    options.channelSlug ?? process.env.ARENA_CHANNEL_SLUG ?? "tiny-seasons";

  const title = `${moment.ko.kanji} — ${moment.ko.romaji}`;
  const description = [
    moment.ko.english,
    "",
    moment.vibe.headline,
    moment.vibe.body,
    moment.weather ? `\nWeather: ${moment.weather.summary}` : "",
    options.imagePrompt ? `\n[image prompt: ${options.imagePrompt}]` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const body: Record<string, unknown> = {
    title,
    description,
  };

  if (options.imageUrl) {
    body.source = { url: options.imageUrl };
  }

  const block = (await arenaFetch(`/channels/${channelSlug}/blocks`, {
    method: "POST",
    body: JSON.stringify(body),
  })) as { id?: number | string };

  return {
    blockId: block.id != null ? String(block.id) : undefined,
    channelSlug,
    created: true,
  };
}

export async function listChannelBlocks(channelSlug: string) {
  return arenaFetch(`/channels/${channelSlug}/contents`);
}
