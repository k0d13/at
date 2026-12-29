import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import { DiscordSnowflake } from '@sapphire/snowflake';
import type {
  APIGuildScheduledEventBase,
  GuildScheduledEventEntityType,
  RESTGetAPIGuildScheduledEventUsersQuery,
  RESTPatchAPIGuildScheduledEventJSONBody,
  RESTPostAPIGuildScheduledEventJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';

export namespace PartialScheduledEvent {
  export type Data = Pick<ScheduledEvent.Data, 'id' | 'guild_id'> & Partial<ScheduledEvent.Data>;
}

export class PartialScheduledEvent<
  D extends PartialScheduledEvent.Data = PartialScheduledEvent.Data,
> extends Base<D> {
  get id() {
    return this['~data'].id;
  }

  // Shows as a card for the event when sent
  override toString() {
    return this.url;
  }

  get url() {
    return `https://discord.com/events/${this.guild.id}/${this.id}`;
  }
  get name(): D['name'] {
    return this['~data'].name;
  }

  get guild() {
    const id = this['~data'].guild_id;
    return this.client.guilds['~get']({ id });
  }

  get createdTimestamp() {
    return DiscordSnowflake.timestampFrom(this.id);
  }
  get createdAt() {
    return new Date(this.createdTimestamp);
  }

  complete(): this is ScheduledEvent {
    return this instanceof ScheduledEvent;
  }

  async fetch(): Promise<ScheduledEvent> {
    return this.guild.fetchScheduledEvent(this.id);
  }

  // Up to 100 at a time, by user id
  async fetchUsers(query: RESTGetAPIGuildScheduledEventUsersQuery = {}) {
    const interested = await this.client.api.guilds //
      .getScheduledEventUsers(this.guild.id, this.id, query);
    return new Collection(interested.map(({ user }) => [user.id, this.client.users['~add'](user)]));
  }

  async edit(options: ScheduledEvent.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds //
      .editScheduledEvent(this.guild.id, this.id, body, { reason });
    this['~patch'](data as Partial<D>);
    return this;
  }

  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteScheduledEvent(this.guild.id, this.id, { reason });
  }
}

export namespace ScheduledEvent {
  export type Data = APIGuildScheduledEventBase<GuildScheduledEventEntityType>;
  export type Resolvable = Snowflake | PartialScheduledEvent;
  export type Options = Payload.Body<RESTPostAPIGuildScheduledEventJSONBody>;
  export type EditOptions = Payload.Body<RESTPatchAPIGuildScheduledEventJSONBody>;
}

export class ScheduledEvent extends PartialScheduledEvent<ScheduledEvent.Data> {
  get description() {
    return this['~data'].description;
  }
  get status() {
    return this['~data'].status;
  }
  get type() {
    return this['~data'].entity_type;
  }
  get image() {
    return this['~data'].image;
  }

  imageUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].image;
    return hash ? this.client.rest.cdn.guildScheduledEventCover(this.id, hash, options) : undefined;
  }

  get interestedCount() {
    return this['~data'].user_count;
  }
  get startsAt() {
    return new Date(this['~data'].scheduled_start_time);
  }

  get endsAt() {
    const ends = this['~data'].scheduled_end_time;
    return ends ? new Date(ends) : undefined;
  }

  get recurrence() {
    return Payload.read(this['~data'].recurrence_rule);
  }

  // Either somewhere else, or in a channel
  get location() {
    return this['~data'].entity_metadata?.location;
  }

  get channel() {
    const id = this['~data'].channel_id;
    if (!id) return undefined;
    return this.client.channels['~getText']<Channel.Voice>({ id, guild_id: this.guild.id });
  }

  get creator() {
    const { creator, creator_id: id } = this['~data'];
    if (creator) return this.client.users['~add'](creator);
    if (!id) return undefined;
    return this.client.users['~get']({ id });
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getScheduledEvent(this.guild.id, this.id, { with_user_count: true });
    this['~patch'](data);
    return this;
  }
}
