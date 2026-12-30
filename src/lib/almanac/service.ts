import { needsAlmanac, type City, type MetroAlmanac } from "@tiny-seasons/core";
import type { GenerateAlmanac } from "./generate.ts";
import type { AlmanacStore } from "./store.ts";

/**
 * - `ready`: a local almanac exists
 * - `canonical`: the metro is in Japan, where the kō are already local
 * - `generating`: being written now; ask again in a minute or two
 * - `unavailable`: none exists, and generation is off or recently failed
 */
export type AlmanacStatus = "ready" | "canonical" | "generating" | "unavailable";

export interface AlmanacLookup {
  status: AlmanacStatus;
  almanac?: MetroAlmanac;
}

const RETRY_AFTER_FAILURE_MS = 10 * 60_000;

export interface AlmanacServiceOptions {
  store: AlmanacStore;
  generate: GenerateAlmanac;
  /** Checked per call so public traffic can't spend money unless switched on. */
  canGenerate: () => boolean;
  now?: () => number;
}

/** Read-through cache: the first request for a metro starts the only generation it needs. */
export class AlmanacService {
  private options: AlmanacServiceOptions;
  private inFlight = new Map<string, Promise<void>>();
  private failedAt = new Map<string, number>();

  constructor(options: AlmanacServiceOptions) {
    this.options = options;
  }

  /**
   * Never waits for the model. `runInBackground` receives the generation
   * promise so the host can keep the process alive until it settles.
   */
  async lookup(
    city: City,
    runInBackground: (work: Promise<void>) => void
  ): Promise<AlmanacLookup> {
    if (!needsAlmanac(city)) return { status: "canonical" };

    const almanac = await this.options.store.get(city.id);
    if (almanac) return { status: "ready", almanac };
    if (this.inFlight.has(city.id)) return { status: "generating" };

    const now = this.options.now ?? Date.now;
    const failedAt = this.failedAt.get(city.id);
    const coolingDown = failedAt != null && now() - failedAt < RETRY_AFTER_FAILURE_MS;
    if (coolingDown || !this.options.canGenerate()) return { status: "unavailable" };

    const work = this.options
      .generate(city)
      .then((result) => this.options.store.set(result))
      .then(
        () => void this.failedAt.delete(city.id),
        (error: unknown) => {
          this.failedAt.set(city.id, now());
          console.error(`Almanac generation failed for ${city.id}:`, error);
        }
      )
      .finally(() => this.inFlight.delete(city.id));
    this.inFlight.set(city.id, work);
    runInBackground(work);
    return { status: "generating" };
  }
}
