import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type {
  ChannelType,
  RESTPostAPIGuildChannelJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { WrongGuildError } from '#/errors/wrong-guild-error.js';
import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import type { ThreadChannel } from '#/structures/channels/thread-channel.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

export namespace GuildChannelManager {
  /** Channel types available for guild channel creation. */
  export type CreatableType = Extract<
    keyof Channel.Types,
    NonNullable<RESTPostAPIGuildChannelJSONBody['type']>
  >;

  /** Guild channel creation options. */
  export type CreateOptions<Type extends CreatableType = CreatableType> =
    Payload.Write<RESTPostAPIGuildChannelJSONBody> & { type?: Type };

  /** Position and category changes for a guild channel. */
  export interface Move {
    /** Channel to move. */
    channel: Channel.Resolvable;
    /** New position in the ordering. */
    position?: number;
    /** Destination category. Pass `null` to remove the channel from its category. */
    parent?: Channel.Resolvable | null;
    /** Whether to copy the destination category's permission overwrites. */
    syncPermissions?: boolean;
  }
}

/** Manages the guild's channels and threads. */
export class GuildChannelManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /**
   * Cached channels and threads in this guild. Empty unless a cache limit is configured. All guilds
   * share the limit.
   */
  get cache() {
    return this.client.channels['~cache'].in(this.#guild.id) as ReadonlyCollection<
      Snowflake,
      Channel.Guild | ThreadChannel
    >;
  }

  /**
   * Returns a cached channel or thread, or fetches it from Discord.
   *
   * @throws If the channel belongs to another guild.
   */
  fetch(
    resolvable: Channel.Resolvable,
    options?: BaseManager.FetchOptions,
  ): Promise<Channel.Guild | ThreadChannel>;
  /** Fetches all guild channels, excluding threads. */
  fetch(): Promise<Collection<Snowflake, Channel.Guild>>;
  async fetch(resolvable?: Channel.Resolvable, options?: BaseManager.FetchOptions) {
    if (resolvable !== undefined) {
      const channel = await this.client.channels.fetch(resolvable, options);
      if (channel.guildId !== this.#guild.id)
        throw new WrongGuildError({
          resource: 'channel',
          id: channel.id,
          expected: this.#guild.id,
          actual: channel.guildId,
        });
      return channel as Channel.Guild | ThreadChannel;
    }

    const channels = await this.client.api.guilds.getChannels(this.#guild.id);
    return new Collection(
      channels.map((data) => {
        const channel = this.client.channels['~cache'].add({ ...data, guild_id: this.#guild.id });
        return [data.id, channel as Channel.Guild];
      }),
    );
  }

  /** Fetches all active threads in the guild. */
  async fetchActiveThreads() {
    const { threads } = await this.client.api.guilds.getActiveThreads(this.#guild.id);

    return new Collection(
      threads.map((data) => {
        const thread = { ...(data as Channel.Data), guild_id: this.#guild.id };
        return [data.id, this.client.channels['~cache'].add(thread) as ThreadChannel];
      }),
    );
  }

  /**
   * Creates a channel. Defaults to a text channel when `type` is omitted.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create<Type extends GuildChannelManager.CreatableType = ChannelType.GuildText>(
    options: GuildChannelManager.CreateOptions<Type>,
    reason?: string,
  ) {
    const data = await this.client.api.guilds //
      .createChannel(this.#guild.id, Payload.write(options), { reason });
    return this.client.channels['~cache'].add(data) as Channel.Types[Type];
  }

  /**
   * Updates a channel.
   *
   * @returns A new channel object. Existing objects are unchanged.
   */
  async edit(channel: Channel.Resolvable, options: Channel.EditOptions, reason?: string) {
    return this.client.channels.edit(channel, options, reason);
  }

  /** Reorders or moves channels. Only include the channels that need to move. */
  async setPositions(moves: readonly GuildChannelManager.Move[], reason?: string) {
    const body = moves.map(({ channel, position, parent, syncPermissions }) => ({
      id: Base['~resolveId'](channel),
      position,
      parent_id: parent && Base['~resolveId'](parent),
      lock_permissions: syncPermissions,
    }));
    await this.client.api.guilds.setChannelPositions(this.#guild.id, body, { reason });
  }

  /** Deletes a channel. */
  async delete(channel: Channel.Resolvable, reason?: string) {
    await this.client.channels.delete(channel, reason);
  }
}
