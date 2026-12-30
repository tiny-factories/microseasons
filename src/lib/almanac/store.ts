import fs from "node:fs/promises";
import path from "node:path";
import type { MetroAlmanac } from "@tiny-seasons/core";

export interface AlmanacStore {
  get(metroId: string): Promise<MetroAlmanac | null>;
  set(almanac: MetroAlmanac): Promise<void>;
}

/**
 * One JSON file per metro. The default directory is meant to be committed, so
 * an almanac is generated once, reviewable in a diff, and ships with a deploy.
 */
export class FileAlmanacStore implements AlmanacStore {
  private dir: string;

  constructor(dir: string) {
    this.dir = dir;
  }

  private file(metroId: string): string {
    if (!/^[a-z0-9-]+$/.test(metroId)) throw new Error(`Invalid metro id: ${metroId}`);
    return path.join(this.dir, `${metroId}.json`);
  }

  async get(metroId: string): Promise<MetroAlmanac | null> {
    try {
      return JSON.parse(await fs.readFile(this.file(metroId), "utf8")) as MetroAlmanac;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async set(almanac: MetroAlmanac): Promise<void> {
    await fs.mkdir(this.dir, { recursive: true });
    const target = this.file(almanac.id);
    // Rename is atomic, so a reader never sees a half-written file.
    const temp = `${target}.${process.pid}.tmp`;
    await fs.writeFile(temp, JSON.stringify(almanac, null, 2) + "\n");
    await fs.rename(temp, target);
  }
}
