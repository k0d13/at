import {
  type GatewayDispatchPayload,
  type GatewaySendPayload,
  type Snowflake,
} from 'discord-api-types/v10';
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
    if (!this.gateway['~send'](guildId, payload))
      throw new Error(`The gateway is not connected for guild ${guildId} in this process`);

    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const expire = () =>
      reject(new Error(`Discord did not answer the gateway request for guild ${guildId} in time`));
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
