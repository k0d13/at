import type { Client } from '#/client/client.js';

export namespace BaseManager {
  /** Options for fetching a resource by ID. */
  export interface FetchOptions {
    /** Bypasses the cache and refreshes the entry with data from Discord. */
    force?: boolean;
  }
}

/** Methods for resources of one type, such as a guild's bans or a channel's messages. */
export abstract class BaseManager {
  readonly client: Client;

  constructor(client: Client) {
    this.client = client;
  }
}
