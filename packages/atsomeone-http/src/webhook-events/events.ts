import { type Client, Entitlement, type Guild, Payload, type User } from 'atsomeone';
import {
  type APIWebhookEventBody,
  ApplicationWebhookEventType,
  GatewayDispatchEvents,
} from 'discord-api-types/v10';

export const Events = {
  ...ApplicationWebhookEventType,
  // The gateway has these too, so a listener is the same for either
  EntitlementCreate: GatewayDispatchEvents.EntitlementCreate,
  EntitlementUpdate: GatewayDispatchEvents.EntitlementUpdate,
  EntitlementDelete: GatewayDispatchEvents.EntitlementDelete,
} as const;

// What Discord sends with each event
export type RawEvents = {
  [Body in APIWebhookEventBody as Body['type']]: Body['data'];
};

// Each returns the arguments listeners get, the same as the gateway for events that both send
export const handlers = {
  [Events.ApplicationAuthorized](
    client,
    data,
  ): [
    user: User,
    guild: Guild | undefined,
    data: Payload.Read<RawEvents[ApplicationWebhookEventType.ApplicationAuthorized]>,
  ] {
    const guild = data.guild && client.guilds['~add'](data.guild);
    return [client.users['~add'](data.user), guild, Payload.read(data)];
  },

  [Events.ApplicationDeauthorized](client, data): [user: User] {
    return [client.users['~add'](data.user)];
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
