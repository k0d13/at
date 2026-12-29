import { existsSync, readFileSync } from 'node:fs';

/** The config of a worker, if there is one in this folder. */
export class WranglerConfig {
  readonly path = ['wrangler.jsonc', 'wrangler.json', 'wrangler.toml'].find((path) =>
    existsSync(path),
  );

  // Cloudflare only runs a task if its schedule is in here too, and says nothing if it is not
  missing(schedules: readonly string[]) {
    if (!this.path) return [];

    const text = readFileSync(this.path, 'utf8');
    return [...new Set(schedules)].filter((schedule) => !text.includes(schedule));
  }
}
