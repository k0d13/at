import { Collection } from '@discordjs/collection';
import type { BaseImageURLOptions } from '@discordjs/rest';
import type {
  APIGuildScheduledEventBase,
  GuildScheduledEventEntityType,
  RESTGetAPIGuildScheduledEventUsersQuery,
  RESTPatchAPIGuildScheduledEventJSONBody,
  RESTPostAPIGuildScheduledEventJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';
import type { Channel } from './channels/channel.js';

export namespace PartialScheduledEvent {
  /** The least that is known of an event: its id and its guild. */
  export type Data = Pick<ScheduledEvent.Data, 'id' | 'guild_id'> & Partial<ScheduledEvent.Data>;
}

/** A scheduled event that Discord may have sent only some of. */
export class PartialScheduledEvent<
  Data extends PartialScheduledEvent.Data = PartialScheduledEvent.Data,
> extends BaseSnowflake<Data> {
  // Shows as a card for the event when sent
  override toString() {
    return this.url;
  }

  get url() {
    return `https://discord.com/events/${this.guild.id}/${this.id}`;
  }
  get name(): Data['name'] {
    return this['~data'].name;
  }

  get guild() {
    const id = this['~data'].guild_id;
    return this.client.guilds['~get']({ id });
  }

  override complete(): this is ScheduledEvent {
    return this instanceof ScheduledEvent;
  }

  /** Fetch the whole event. */
  async fetch(): Promise<ScheduledEvent> {
    return this.guild.fetchScheduledEvent(this.id);
  }

  /**
   * Fetch the users interested in the event, by user id.
   *
   * Discord gives at most 100 at a time.
   */
  async fetchUsers(options: ScheduledEvent.UsersOptions = {}) {
    const interested = await this.client.api.guilds //
      .getScheduledEventUsers(this.guild.id, this.id, options);
    return new Collection(interested.map(({ user }) => [user.id, this.client.users['~add'](user)]));
  }

  /**
   * Change the event.
   *
   * @param reason Shown in the audit log
   */
  async edit(options: ScheduledEvent.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds //
      .editScheduledEvent(this.guild.id, this.id, body, { reason });
    this['~patch'](data as Partial<Data>);
    return this;
  }

  /** Delete the event. */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteScheduledEvent(this.guild.id, this.id, { reason });
  }
}

export namespace ScheduledEvent {
  /** Discord's scheduled event. */
  export type Data = APIGuildScheduledEventBase<GuildScheduledEventEntityType>;

  /** A new scheduled event. */
  export type Options = Payload.Body<RESTPostAPIGuildScheduledEventJSONBody>;

  /** Which of the interested users to get. */
  export type UsersOptions = Omit<RESTGetAPIGuildScheduledEventUsersQuery, 'with_member'>;

  /** What to change on a scheduled event. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildScheduledEventJSONBody>;
}

/** A scheduled event with everything Discord sends. */
export class ScheduledEvent extends PartialScheduledEvent<ScheduledEvent.Data> {
  get description() {
    return this['~data'].description ?? undefined;
  }
  get status() {
    return this['~data'].status;
  }
  get type() {
    return this['~data'].entity_type;
  }
  get image() {
    return this['~data'].image ?? undefined;
  }

  /**
   * Get the URL of the cover image.
   *
   * @returns Undefined if it has none
   */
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

  /** Where it is, if it is somewhere else rather than in a channel. */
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
