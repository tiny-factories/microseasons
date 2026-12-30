import type { Notifier, SeasonMoment } from "./types.js";

export class TwilioSmsNotifier implements Notifier {
  constructor(
    private accountSid: string,
    private authToken: string,
    private fromNumber: string,
    private defaultRecipient: string
  ) {}

  async send(
    payload: SeasonMoment,
    channel: "sms" | "push" | "email",
    recipient?: string
  ): Promise<void> {
    if (channel !== "sms") {
      throw new Error(`TwilioSmsNotifier only supports sms, got ${channel}`);
    }

    const to = recipient ?? this.defaultRecipient;
    const body = [
      payload.ko.kanji,
      payload.ko.romaji,
      "",
      payload.vibe.headline,
      payload.vibe.body,
    ].join("\n");

    const auth = Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64");
    const params = new URLSearchParams({ To: to, From: this.fromNumber, Body: body });

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      }
    );

    if (!res.ok) {
      throw new Error(`Twilio SMS failed: ${res.status} ${await res.text()}`);
    }
  }
}

export function createNotifier(): Notifier | null {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  const to = process.env.WATCHER_PHONE_NUMBER;
  if (sid && token && from && to) {
    return new TwilioSmsNotifier(sid, token, from, to);
  }
  return null;
}

/** Logs instead of sending — for dev / missing credentials */
export class ConsoleNotifier implements Notifier {
  async send(payload: SeasonMoment, channel: string): Promise<void> {
    console.log(`[notifier:${channel}]`, payload.ko.kanji, payload.ko.romaji);
    console.log(payload.vibe.headline);
    console.log(payload.vibe.body);
  }
}
