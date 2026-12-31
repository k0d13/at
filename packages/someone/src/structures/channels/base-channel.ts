import { channelMention } from '@discordjs/formatters';
import type { ChannelType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { MissingGuildError } from '#/errors/missing-guild-error.js';
import { ChannelFlagsBitField } from '#/utils/bit-fields/channel-flags-bit-field.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { BaseSnowflake } from '../base-snowflake.js';
import type { Guild, PartialGuild } from '../guild.js';
import type { Channel } from './channel.js';

/**
 * Shared channel properties, including channels known only by ID. Channels supplied with
 * interactions may contain partial data.
 */
export class BaseChannel<
  Type extends ChannelType | undefined = ChannelType | undefined,
> extends BaseSnowflake<Channel.PartialData> {
  readonly '~isComplete': boolean;

  constructor(client: Client, data: Channel.PartialData, isComplete = true) {
    super(client, data);
    this['~isComplete'] = isComplete;
  }

  override toString() {
    return channelMention(this.id);
  }

  get type() {
    return this['~data'].type as Type;
  }

  get name() {
    return this['~data'].name ?? undefined;
  }

  /** Channel flags, or `undefined` if omitted by Discord. */
  get flags() {
    const { flags } = this['~data'];
    return flags === undefined ? undefined : new ChannelFlagsBitField(flags);
  }

  /**
   * Permissions the caller has in the channel. Only available on channels picked in an interaction,
   * such as in a channel option.
   */
  get permissions() {
    const { permissions } = this['~data'];
    return permissions === undefined ? undefined : new PermissionsBitField(BigInt(permissions));
  }

  /** Permissions the bot has in the channel. Only available on channels picked in an interaction. */
  get appPermissions() {
    const { app_permissions: permissions } = this['~data'];
    return permissions === undefined ? undefined : new PermissionsBitField(BigInt(permissions));
  }

  /** Guild ID, or `undefined` for direct messages. */
  get guildId() {
    return this['~data'].guild_id;
  }
  get guild(): Guild | PartialGuild | undefined {
    const id = this['~data'].guild_id;
    if (!id) return undefined;
    return this.client.guilds['~get']({ id });
  }

  override complete() {
    return this['~isComplete'] && this.type !== undefined;
  }

  /**
   * Fetches the channel from Discord.
   *
   * @returns A new object if the channel was partial or its type changed.
   */
  async fetch(): Promise<Channel.Of<Type>> {
    const data = await this.client.api.channels.get(this.id);
    // Converting between text and announcement channels changes the channel class
    const isSame = this.complete() && this.type === data.type;
    const channel = isSame ? this['~patch'](data) : this.client.channels['~cache'].add(data);
    return channel as Channel.Of<Type>;
  }

  /**
   * Updates the channel.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new channel object. The original is unchanged.
   */
  async edit(options: Channel.EditOptions, reason?: string): Promise<Channel.Of<Type>> {
    const channel = await this.client.channels.edit(this, options, reason);
    return channel as Channel.Of<Type>;
  }

  /** Deletes the channel. */
  async delete(reason?: string) {
    await this.client.channels.delete(this, reason);
  }

  // Threads inherit permission overwrites from their parent channel
  async '~fetchPermitting'(): Promise<BaseChannel> {
    if (this['~data'].permission_overwrites) return this;
    if (this.complete())
      throw new MissingGuildError({
        feature: 'Reading channel permissions',
        id: this.id,
      });

    const channel: BaseChannel = await this.fetch();
    return channel['~fetchPermitting']();
  }
}
