import type { Client } from 'atsomeone';
import type { APIGatewayBotInfo } from 'discord-api-types/v10';

/** What Discord says about connecting, and its limits on new sessions. */
export class GatewayInfo {
  readonly #client: Client;
  #info: APIGatewayBotInfo | undefined;
  #expiresAt = 0;
  readonly #nextTurns = new Map<number, number>();

  constructor(client: Client) {
    this.#client = client;
  }

  // Shards share it for a minute, as Discord limits how often it can be asked for
  async fetch() {
    if (this.#info && Date.now() < this.#expiresAt) return this.#info;

    this.#info = await this.#client.api.gateway.getBot();
    this.#expiresAt = Date.now() + 60_000;
    return this.#info;
  }

  // Waits until a shard can start a new session
  async takeTurn(shardId: number) {
    const info = await this.fetch();
    const limit = info.session_start_limit;

    // Discord resets the token of a bot that goes over this
    if (limit.remaining < 1) {
      const minutes = Math.ceil(limit.reset_after / 60_000);
      throw new Error(`Discord allows no more new sessions for ${minutes} minutes`);
    }
    limit.remaining--;

    // It also puts shards in groups, and allows one from each every five seconds. This leaves a
    // little more
    const group = shardId % limit.max_concurrency;
    const turn = Math.max(Date.now(), this.#nextTurns.get(group) ?? 0);
    this.#nextTurns.set(group, turn + 5500);
    await new Promise((resolve) => setTimeout(resolve, turn - Date.now()));
    return info;
  }
}
