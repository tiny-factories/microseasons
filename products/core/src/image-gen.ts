import type { ImageGenOptions, ImageGenResult, ImageGenerator } from "./types.js";

const STYLE =
  "soft Japanese woodblock-inspired illustration, muted natural palette, minimal composition, no text";

export class TemplateImageGenerator implements ImageGenerator {
  async generate(options: ImageGenOptions): Promise<ImageGenResult> {
    const { moment } = options;
    const imagePrompt = [
      STYLE,
      options.style,
      `${moment.ko.kanji} (${moment.ko.english})`,
      moment.local.phenomena.join(", "),
      moment.ko.majorSeason,
      moment.vibe.energy,
    ]
      .filter(Boolean)
      .join(". ");

    return { imagePrompt };
  }
}

export class OpenAIImageGenerator implements ImageGenerator {
  constructor(
    private apiKey: string,
    private template = new TemplateImageGenerator()
  ) {}

  async generate(options: ImageGenOptions): Promise<ImageGenResult> {
    const { imagePrompt } = await this.template.generate(options);

    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-image-1",
        prompt: imagePrompt,
        n: 1,
        size: "1024x1024",
      }),
    });

    if (!res.ok) {
      return { imagePrompt };
    }

    const data = (await res.json()) as {
      data?: Array<{ url?: string; b64_json?: string }>;
    };
    const url = data.data?.[0]?.url;
    return { imagePrompt, imageUrl: url };
  }
}

export function createImageGenerator(): ImageGenerator {
  const key = process.env.OPENAI_API_KEY;
  if (key) return new OpenAIImageGenerator(key);
  return new TemplateImageGenerator();
}
