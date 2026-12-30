import Anthropic from "@anthropic-ai/sdk";
import {
  ALMANAC_OUTPUT_SCHEMA,
  buildAlmanacPrompt,
  OpenMeteoClient,
  parseAlmanac,
  summarizeClimate,
  type AlmanacPrompt,
  type City,
  type MetroAlmanac,
} from "@tiny-seasons/core";

export const DEFAULT_ALMANAC_MODEL = "claude-opus-5-6";
const CLIMATE_YEARS = 10;

export type GenerateAlmanac = (city: City) => Promise<MetroAlmanac>;

/** Sends a prompt and returns the model's JSON plus the model that wrote it. */
export type CompleteJson = (prompt: AlmanacPrompt) => Promise<{ json: unknown; model: string }>;

export const completeWithClaude: CompleteJson = async ({ system, user }) => {
  const client = new Anthropic();
  const message = await client.beta.messages
    .stream({
      model: process.env.ALMANAC_MODEL || DEFAULT_ALMANAC_MODEL,
      max_tokens: 32_000,
      system,
      messages: [{ role: "user", content: user }],
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: ALMANAC_OUTPUT_SCHEMA },
      },
      // If a safety classifier declines, the API retries on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    })
    .finalMessage();

  if (message.stop_reason !== "end_turn") {
    throw new Error(`Claude returned no usable almanac (${message.stop_reason})`);
  }
  const text = message.content.filter((block) => block.type === "text").at(-1)?.text;
  if (!text) throw new Error("Claude returned an empty almanac");
  return { json: JSON.parse(text), model: message.model };
};

export function createAlmanacGenerator(
  deps: { climate?: OpenMeteoClient; complete?: CompleteJson; now?: () => Date } = {}
): GenerateAlmanac {
  const climate = deps.climate ?? new OpenMeteoClient();
  const complete = deps.complete ?? completeWithClaude;
  const now = deps.now ?? (() => new Date());

  return async (city) => {
    const lastFullYear = now().getUTCFullYear() - 1;
    const history = await climate.getDailyHistory(
      city.lat,
      city.lon,
      `${lastFullYear - CLIMATE_YEARS + 1}-01-01`,
      `${lastFullYear}-12-31`
    );
    const prompt = buildAlmanacPrompt(
      city,
      summarizeClimate(history),
      now().getUTCFullYear(),
      CLIMATE_YEARS
    );
    const { json, model } = await complete(prompt);
    return parseAlmanac(json, city, { generator: model, generatedAt: now().toISOString() });
  };
}
