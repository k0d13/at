import { type Client, Entitlement, type Guild, Payload, type User } from 'bitzer';
import type { RawEvents } from './events.js';

// Each returns the arguments listeners get, the same as the gateway for events that both send
export const handlers = {
  applicationAuthorized(
    client,
    data,
  ): [
    user: User,
    guild: Guild | undefined,
    data: Payload.Read<RawEvents['applicationAuthorized']>,
  ] {
    const guild = data.guild && client.guilds['~add'](data.guild);
    return [client.users['~add'](data.user), guild, Payload.read(data)];
  },

  applicationDeauthorized(client, data): [user: User] {
    return [client.users['~add'](data.user)];
  },

  entitlementCreate(client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  entitlementUpdate(client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  entitlementDelete(client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },

  questUserEnrollment(): [] {
    return [];
  },
} satisfies {
  [Name in keyof RawEvents]: (client: Client, data: RawEvents[Name]) => unknown[];
};
