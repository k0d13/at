import { type Client, Entitlement, type Guild, Payload, type User } from 'atsomeone';
import {
  type APIWebhookEventBody,
  ApplicationWebhookEventType,
  GatewayDispatchEvents,
} from 'discord-api-types/v10';

export const Events = {
  ...ApplicationWebhookEventType,
  // Use the same listener arguments for events shared with the gateway
  EntitlementCreate: GatewayDispatchEvents.EntitlementCreate,
  EntitlementUpdate: GatewayDispatchEvents.EntitlementUpdate,
  EntitlementDelete: GatewayDispatchEvents.EntitlementDelete,
} as const;

// Raw Discord payloads by event name
export type RawEvents = {
  [Body in APIWebhookEventBody as Body['type']]: Body['data'];
};

// Build listener arguments using the same conventions as the gateway
export const handlers = {
  [Events.ApplicationAuthorized](
    client,
    data,
  ): [
    user: User,
    guild: Guild | undefined,
    data: Payload.Read<RawEvents[ApplicationWebhookEventType.ApplicationAuthorized]>,
  ] {
    const guild = data.guild && client.guilds['~cache'].add(data.guild);
    return [client.users['~cache'].add(data.user), guild, Payload.read(data)];
  },

  [Events.ApplicationDeauthorized](client, data): [user: User] {
    return [client.users['~cache'].add(data.user)];
  },

  [Events.EntitlementCreate](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  [Events.EntitlementUpdate](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  [Events.EntitlementDelete](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },

  [Events.QuestUserEnrollment](): [] {
    return [];
  },
} satisfies {
  [Name in keyof RawEvents]: (client: Client, data: RawEvents[Name]) => unknown[];
};
