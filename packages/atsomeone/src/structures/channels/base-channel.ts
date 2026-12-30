import { channelMention } from '@discordjs/formatters';
import type { ChannelType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from '../base-snowflake.js';
import type { Guild, PartialGuild } from '../guild.js';
import type { Channel } from './channel.js';

/**
 * What every kind of channel has, and all there is when only an id is known.
 *
 * One Discord sent only some of, such as with an interaction, is not complete.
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

  /** Undefined in a DM. */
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
   * Fetch the channel from Discord.
   *
   * @returns A new object if this was not complete or its type has changed
   */
  async fetch(): Promise<Channel.Of<Type>> {
    return this['~refresh'](await this.client.api.channels.get(this.id));
  }

  /**
   * Change the channel.
   *
   * @param reason Shown in the audit log
   * @returns A new object if this was not complete or its type has changed
   */
  async edit(options: Channel.EditOptions, reason?: string): Promise<Channel.Of<Type>> {
    const data = await this.client.api.channels //
      .edit(this.id, Payload.write(options), { reason });
    return this['~refresh'](data);
  }

  /** Delete the channel, and remove it from the cache. */
  async delete(reason?: string) {
    await this.client.api.channels.delete(this.id, { reason });
    this.client.channels['~remove'](this.id);
  }

  // Whichever channel says what can be done here, which for a thread is the one it is in
  async '~fetchPermitting'(): Promise<BaseChannel> {
    if (this['~data'].permission_overwrites) return this;
    if (this.complete()) throw new Error(`Channel ${this.id} is not in a guild`);

    const channel: BaseChannel = await this.fetch();
    return channel['~fetchPermitting']();
  }

  // Text channels can become announcement channels and back, which takes another class
  '~refresh'(data: Channel.Data): Channel.Of<Type> {
    const isSame = this.complete() && this.type === data.type;
    const channel = isSame ? this['~patch'](data) : this.client.channels['~add'](data);
    return channel as Channel.Of<Type>;
  }
}
