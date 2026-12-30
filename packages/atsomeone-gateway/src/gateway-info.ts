import type { Client } from 'atsomeone';
import type { APIGatewayBotInfo } from 'discord-api-types/v10';

/** Gateway connection details and session start limits reported by Discord. */
export class GatewayInfo {
  readonly #client: Client;
  #info: APIGatewayBotInfo | undefined;
  #expiresAt = 0;
  readonly #nextTurns = new Map<number, number>();

  constructor(client: Client) {
    this.#client = client;
  }

  // Share gateway info across shards for a minute to limit requests to Discord
  async fetch() {
    if (this.#info && Date.now() < this.#expiresAt) return this.#info;

    this.#info = await this.#client.api.gateway.getBot();
    this.#expiresAt = Date.now() + 60_000;
    return this.#info;
  }

  // Wait for a session start slot for this shard
  async takeTurn(shardId: number) {
    const info = await this.fetch();
    const limit = info.session_start_limit;

    // Exceeding the session start limit can trigger a bot token reset
    if (limit.remaining < 1) {
      const minutes = Math.ceil(limit.reset_after / 60_000);
      throw new Error(`Gateway session start limit reached. Retry in ${minutes} min`);
    }
    limit.remaining--;

    // Discord allows one session start per concurrency group every five seconds. Leave a small
    // buffer between starts
    const group = shardId % limit.max_concurrency;
    const turn = Math.max(Date.now(), this.#nextTurns.get(group) ?? 0);
    this.#nextTurns.set(group, turn + 5500);
    await new Promise((resolve) => setTimeout(resolve, turn - Date.now()));
    return info;
  }
}
