import {
  type GatewayDispatchPayload,
  GatewayOpcodes,
  type GatewaySendPayload,
  type Snowflake,
} from 'discord-api-types/v10';
import { GatewayTimeoutError } from '#/errors/gateway-timeout-error.js';
import { GuildNotConnectedError } from '#/errors/guild-not-connected-error.js';
import type { Gateway } from './gateway.js';

export namespace GatewayRequest {
  // Reads an event with its listener arguments. Returns whether the answer is complete, or
  // undefined for an unrelated event
  export type Receive = (payload: GatewayDispatchPayload, args: unknown[]) => boolean | undefined;
}

/** Sends one kind of request over the gateway and collects the events that answer it. */
export abstract class GatewayRequest {
  protected readonly gateway: Gateway;
  readonly #receivers = new Set<GatewayRequest.Receive>();

  constructor(gateway: Gateway) {
    this.gateway = gateway;
  }

  // Runs after the handler has updated the cache
  receive(payload: GatewayDispatchPayload, args: unknown[]) {
    for (const receive of this.#receivers) receive(payload, args);
  }

  // Discord does not report refused requests, so give up after a period without an answer
  protected async ask(
    guildId: Snowflake,
    payload: GatewaySendPayload,
    receive: GatewayRequest.Receive,
  ) {
    const request = GatewayOpcodes[payload.op];
    if (!this.gateway[' shardOf'](guildId)?.send(payload))
      throw new GuildNotConnectedError({ guildId, request });

    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const expire = () => reject(new GatewayTimeoutError({ guildId, request, waited: 10_000 }));
    let timeout = setTimeout(expire, 10_000);

    const receiver: GatewayRequest.Receive = (payload, args) => {
      try {
        const isDone = receive(payload, args);
        if (isDone) resolve();
        if (isDone !== false) return isDone;

        clearTimeout(timeout);
        timeout = setTimeout(expire, 10_000);
        return isDone;
      } catch (error) {
        reject(error);
        return undefined;
      }
    };

    this.#receivers.add(receiver);
    try {
      await promise;
    } finally {
      clearTimeout(timeout);
      this.#receivers.delete(receiver);
    }
  }
}
