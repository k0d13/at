import { channelMention } from '@discordjs/formatters';
import { DiscordSnowflake } from '@sapphire/snowflake';
import type { ChannelType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Base } from '../base.js';
import type { Guild, PartialGuild } from '../guild.js';
import type { Channel } from './channel.js';

// What every kind has, and all there is when only an id is known. One Discord sent only some of,
// such as with an interaction, is not complete
export class BaseChannel<
  Type extends ChannelType | undefined = ChannelType | undefined,
> extends Base<Channel.PartialData> {
  readonly '~isComplete': boolean;

  constructor(client: Client, data: Channel.PartialData, isComplete = true) {
    super(client, data);
    this['~isComplete'] = isComplete;
  }

  get id() {
    return this['~data'].id;
  }
  override toString() {
    return channelMention(this.id);
  }

  get type() {
    return this['~data'].type as Type;
  }
  // Not for a DM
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

  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  complete() {
    return this['~isComplete'] && this.type !== undefined;
  }

  async fetch(): Promise<Channel.Of<Type>> {
    return this['~refresh'](await this.client.api.channels.get(this.id));
  }

  async edit(options: Channel.EditOptions, reason?: string): Promise<Channel.Of<Type>> {
    const data = await this.client.api.channels //
      .edit(this.id, Payload.write(options), { reason });
    return this['~refresh'](data);
  }

  async delete(reason?: string) {
    await this.client.api.channels.delete(this.id, { reason });
    this.client.channels['~remove'](this.id);
  }

  // Text channels can become announcement channels and back, which takes another class
  '~refresh'(data: Channel.Data): Channel.Of<Type> {
    const isSame = this.complete() && this.type === data.type;
    const channel = isSame ? this['~patch'](data) : this.client.channels['~add'](data);
    return channel as Channel.Of<Type>;
  }
}
