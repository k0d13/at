import type { BaseImageURLOptions } from '@discordjs/rest';
import type {
  APIGuildScheduledEventBase,
  GuildScheduledEventEntityType,
  RESTGetAPIGuildScheduledEventUsersQuery,
  RESTPatchAPIGuildScheduledEventJSONBody,
  RESTPostAPIGuildScheduledEventJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace PartialScheduledEvent {
  /** Minimum event data, including the event ID and guild ID. */
  export type Data = Pick<ScheduledEvent.Data, 'id' | 'guild_id'> & Partial<ScheduledEvent.Data>;
}

/** A scheduled event with partial data. */
export class PartialScheduledEvent<
  Data extends PartialScheduledEvent.Data = PartialScheduledEvent.Data,
> extends BaseSnowflake<Data> {
  // Discord embeds this URL as an event card
  override toString() {
    return this.url;
  }

  get url() {
    return `https://discord.com/events/${this.guild.id}/${this.id}`;
  }
  get name(): Data['name'] {
    return this[' data'].name;
  }

  get guild() {
    const id = this[' data'].guild_id;
    return this.client.guilds[' get']({ id });
  }

  override complete(): this is ScheduledEvent {
    return this instanceof ScheduledEvent;
  }

  /** Fetches the full scheduled event. */
  async fetch(): Promise<ScheduledEvent> {
    return this.guild.scheduledEvents.fetch(this);
  }

  /**
   * Fetches up to 100 interested users per page. Both collections are keyed by user ID.
   * Set `withMember` to include guild profiles for users who are members.
   */
  async fetchUsers(options: ScheduledEvent.UsersOptions = {}) {
    return this.guild.scheduledEvents.fetchUsers(this, options);
  }

  /**
   * Updates the scheduled event.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new scheduled event object. The original is unchanged.
   */
  async edit(options: ScheduledEvent.EditOptions, reason?: string): Promise<ScheduledEvent> {
    return this.guild.scheduledEvents.edit(this, options, reason);
  }

  /** Deletes the scheduled event. */
  async delete(reason?: string) {
    await this.guild.scheduledEvents.delete(this, reason);
  }
}

export namespace ScheduledEvent {
  /** Discord payload for a scheduled event. */
  export type Data = APIGuildScheduledEventBase<GuildScheduledEventEntityType>;

  /** Scheduled event or event ID. */
  export type Resolvable = Snowflake | PartialScheduledEvent;

  /** Options for creating a scheduled event. Supply the image as its contents or a data URI. */
  export type Options = Payload.Body<RESTPostAPIGuildScheduledEventJSONBody, 'image'>;

  /** Pagination options for users interested in the event. */
  export interface UsersOptions extends Omit<
    RESTGetAPIGuildScheduledEventUsersQuery,
    'with_member'
  > {
    /** Include guild profiles for interested users who are members. */
    withMember?: boolean;
  }

  /** Changes to an existing scheduled event. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildScheduledEventJSONBody, 'image'>;
}

/** A scheduled event with the full data supplied by Discord. */
export class ScheduledEvent extends PartialScheduledEvent<ScheduledEvent.Data> {
  get description() {
    return this[' data'].description ?? undefined;
  }
  get privacyLevel() {
    return this[' data'].privacy_level;
  }

  /** ID of the associated entity, when available. */
  get entityId() {
    return this[' data'].entity_id;
  }

  get status() {
    return this[' data'].status;
  }
  get type() {
    return this[' data'].entity_type;
  }
  get image() {
    return this[' data'].image ?? undefined;
  }

  /**
   * Returns the event's cover image URL.
   *
   * @returns `undefined` if the event has no cover image.
   */
  imageUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].image;
    return hash ? this.client.rest.cdn.guildScheduledEventCover(this.id, hash, options) : undefined;
  }

  get interestedCount() {
    return this[' data'].user_count;
  }
  get startsAt() {
    return new Date(this[' data'].scheduled_start_time);
  }

  get endsAt() {
    const ends = this[' data'].scheduled_end_time;
    return ends ? new Date(ends) : undefined;
  }

  get recurrence() {
    return Payload.read(this[' data'].recurrence_rule);
  }

  /** Location of an event held outside a Discord channel. */
  get location() {
    return this[' data'].entity_metadata?.location;
  }

  get channel() {
    const id = this[' data'].channel_id;
    if (!id) return undefined;
    return this.client.channels[' getVoice']({ id, guild_id: this.guild.id });
  }

  get creator() {
    const { creator, creator_id: id } = this[' data'];
    if (creator) return this.client.users[' get'](creator);
    if (!id) return undefined;
    return this.client.users[' get']({ id });
  }

  override async fetch() {
    const data = await this.client.api.guilds //
      .getScheduledEvent(this.guild.id, this.id, { with_user_count: true });
    this[' patch'](data);
    return this;
  }
}
