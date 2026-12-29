import { Client } from 'atsomeone';
import { ApplicationWebhookType, InteractionType } from 'discord-api-types/v10';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { Interactions } from './interactions/interactions.js';
import { WebhookEvents } from './webhook-events/webhook-events.js';

const context = { waitUntil: (work: Promise<unknown>) => void work.catch(() => {}) };
const hex = (bytes: ArrayBuffer) => Buffer.from(bytes).toString('hex');

let keys: CryptoKeyPair;
let publicKey: string;

beforeAll(async () => {
  keys = (await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify'])) as CryptoKeyPair;
  publicKey = hex(await crypto.subtle.exportKey('raw', keys.publicKey));
});

async function sign(data: object, sent = JSON.stringify(data)) {
  const timestamp = '1700000000';
  const signed = new TextEncoder().encode(timestamp + JSON.stringify(data));
  const signature = await crypto.subtle.sign('Ed25519', keys.privateKey, signed);

  return new Request('https://bot.example.com', {
    method: 'POST',
    headers: { 'x-signature-ed25519': hex(signature), 'x-signature-timestamp': timestamp },
    body: sent,
  });
}

const ping = { type: InteractionType.Ping, id: '1', application_id: '2', token: 'token' };

describe('Interactions', () => {
  const create = () =>
    new Client({ env: { token: 'token', publicKey }, plugins: [new Interactions()] });

  it('answers a ping, which is how Discord checks an address', async () => {
    const response = await create()
      .plugin(Interactions)
      .handle(await sign(ping), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ type: 1 });
  });

  it('turns away a body that was changed', async () => {
    const request = await sign(ping, JSON.stringify({ ...ping, id: '3' }));
    const response = await create().plugin(Interactions).handle(request, context);

    expect(response.status).toBe(401);
  });

  it.each([{}, { 'x-signature-ed25519': 'ab', 'x-signature-timestamp': '1700000000' }])(
    'turns away a request that is not signed properly (%j)',
    async (headers) => {
      const request = new Request('https://bot.example.com', {
        method: 'POST',
        headers: headers as Record<string, string>,
        body: JSON.stringify(ping),
      });
      const response = await create().plugin(Interactions).handle(request, context);

      expect(response.status).toBe(401);
    },
  );
});

describe('WebhookEvents', () => {
  const event = {
    type: ApplicationWebhookType.Event,
    application_id: '2',
    event: {
      type: WebhookEvents.Events.ApplicationDeauthorized,
      timestamp: '2026-01-01T00:00:00.000Z',
      data: { user: { id: '3', username: 'biscuit', discriminator: '0', avatar: null } },
    },
  };
  const create = () =>
    new Client({ env: { token: 'token', publicKey }, plugins: [new WebhookEvents()] });

  it('gives an event to its listeners', async () => {
    const client = create();
    const listener = vi.fn();
    client.on(WebhookEvents.Events.ApplicationDeauthorized, listener);

    const response = await client.plugin(WebhookEvents).handle(await sign(event), context);

    expect(response.status).toBe(204);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('fails when a listener does, so that Discord sends it again', async () => {
    const client = create();
    client.on(WebhookEvents.Events.ApplicationDeauthorized, () => {
      throw new Error('Oops');
    });

    await expect(client.plugin(WebhookEvents).handle(await sign(event), context)).rejects.toThrow(
      'Oops',
    );
  });
});
