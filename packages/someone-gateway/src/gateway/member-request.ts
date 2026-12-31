import { Collection } from '@discordjs/collection';
import {
  type BaseManager,
  type GuildMember,
  type GuildMemberManager,
  MissingCacheError,
  type PartialGuild,
  PartialGuildMember,
} from 'atsomeone';
import {
  GatewayDispatchEvents,
  GatewayIntentBits,
  GatewayOpcodes,
  type GatewayRequestGuildMembersDataWithQuery,
  type GatewayRequestGuildMembersDataWithUserIds,
  type Snowflake,
} from 'discord-api-types/v10';
import { GatewayRateLimitError } from '#/errors/gateway-rate-limit-error.js';
import { MissingIntentError } from '#/errors/missing-intent-error.js';
import { GatewayRequest } from './gateway-request.js';
import type { Gateway } from './gateway.js';

export namespace MemberRequest {
  export type Options =
    | Pick<GatewayRequestGuildMembersDataWithUserIds, 'user_ids' | 'presences'>
    | Pick<GatewayRequestGuildMembersDataWithQuery, 'query' | 'limit' | 'presences'>;
}

/** Fetches guild members over the gateway when it saves requests. */
export class MemberRequest extends GatewayRequest {
  // Returns undefined when HTTP should answer instead. Only presences have no HTTP fallback
  async fetch(
    manager: GuildMemberManager,
    target:
      | GuildMember.Resolvable
      | readonly GuildMember.Resolvable[]
      | (GuildMemberManager.FetchOptions & Gateway.PresenceOptions) = {},
    { force, presences }: BaseManager.FetchOptions & Gateway.PresenceOptions = {},
  ) {
    if (typeof target === 'string' || target instanceof PartialGuildMember) return undefined;
    if (Array.isArray(target)) return this.#fetchMany(manager, target, { force, presences });

    const options = target as GuildMemberManager.FetchOptions & Gateway.PresenceOptions;
    if (options.limit !== undefined) return undefined;
    return this.#try(manager, undefined, options.presences);
  }

  async #fetchMany(
    manager: GuildMemberManager,
    resolvables: readonly GuildMember.Resolvable[],
    { force, presences }: BaseManager.FetchOptions & Gateway.PresenceOptions,
  ) {
    const ids = resolvables.map((member) => (typeof member === 'string' ? member : member.id));
    // A cached member says nothing about whether their presence is known
    const cached = force || presences ? [] : ids.flatMap((id) => manager.cache.get(id) ?? []);
    const members = new Collection(cached.map((member) => [member.id, member]));
    const missing = [...new Set(ids)].filter((id) => !members.has(id));

    // HTTP takes no more requests for a single member
    if (missing.length < 2 && !presences) return undefined;
    const requested = await this.#try(manager, missing, presences);
    return requested && members.concat(requested);
  }

  async #try(
    manager: GuildMemberManager,
    ids: readonly Snowflake[] | undefined,
    presences: boolean | undefined,
  ) {
    try {
      return await this.#request(manager, ids, presences);
    } catch (error) {
      if (presences) throw error;
      return undefined;
    }
  }

  async #request(
    { client, '~guild': guild }: GuildMemberManager,
    ids: readonly Snowflake[] | undefined,
    presences: boolean | undefined,
  ) {
    if (!ids && !(this.gateway['~intents'] & GatewayIntentBits.GuildMembers))
      throw new MissingIntentError({
        feature: 'Fetching every member',
        intent: 'GuildMembers',
        intents: this.gateway['~intents'],
      });
    if (presences && !(this.gateway['~intents'] & GatewayIntentBits.GuildPresences))
      throw new MissingIntentError({
        feature: 'Fetching presences',
        intent: 'GuildPresences',
        intents: this.gateway['~intents'],
      });
    if (presences && !client['~limits'].presences)
      throw new MissingCacheError({
        feature: 'Fetching presences',
        limit: 'presences',
        limits: client['~limits'],
      });

    const members = new Collection<Snowflake, GuildMember>();
    if (!ids) {
      await this.#collect(guild, { query: '', limit: 0, presences }, members);
      return members;
    }

    // Discord accepts up to 100 users per request
    for (let start = 0; start < ids.length; start += 100) {
      const userIds = ids.slice(start, start + 100);
      await this.#collect(guild, { user_ids: userIds, presences }, members);
    }

    return members;
  }

  async #collect(
    guild: PartialGuild,
    options: MemberRequest.Options,
    members: Collection<Snowflake, GuildMember>,
  ) {
    // Discord ignores a nonce longer than 32 characters
    const nonce = crypto.randomUUID().replaceAll('-', '');
    const d = { ...options, guild_id: guild.id, nonce };

    await this.ask(guild.id, { op: GatewayOpcodes.RequestGuildMembers, d }, (payload, args) => {
      if (payload.t === GatewayDispatchEvents.RateLimited && payload.d.meta.nonce === nonce)
        throw new GatewayRateLimitError({
          guildId: guild.id,
          retryAfter: payload.d.retry_after * 1000,
        });
      if (payload.t !== GatewayDispatchEvents.GuildMembersChunk || payload.d.nonce !== nonce)
        return undefined;

      for (const member of args[1] as GuildMember[]) members.set(member.id, member);
      return payload.d.chunk_index + 1 >= payload.d.chunk_count;
    });
  }
}
