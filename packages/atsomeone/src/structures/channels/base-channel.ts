import { channelMention } from '@discordjs/formatters';
import type { ChannelType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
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

  /** Guild ID, or `undefined` for direct messages. */
  get name() {
    return this['~data'].name ?? undefined;
  }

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
    const channel = isSame ? this['~patch'](data) : this.client.channels['~add'](data);
    return channel as Channel.Of<Type>;
  }

  /**
   * Updates the channel.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new channel object. The original is unchanged.
   */
  async edit(options: Channel.EditOptions, reason?: string): Promise<Channel.Of<Type>> {
    const data = await this.client.api.channels //
      .edit(this.id, Payload.write(options), { reason });
    return this.client.channels['~make'](data) as Channel.Of<Type>;
  }

  /** Deletes the channel. */
  async delete(reason?: string) {
    await this.client.api.channels.delete(this.id, { reason });
  }

  // Threads inherit permission overwrites from their parent channel
  async '~fetchPermitting'(): Promise<BaseChannel> {
    if (this['~data'].permission_overwrites) return this;
    if (this.complete()) throw new Error(`Channel ${this.id} does not belong to a guild`);

    const channel: BaseChannel = await this.fetch();
    return channel['~fetchPermitting']();
  }
}
