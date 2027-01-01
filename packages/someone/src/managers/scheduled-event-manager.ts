import { Collection } from '@discordjs/collection';
import type {
  RESTPatchAPIGuildScheduledEventJSONBody,
  RESTPostAPIGuildScheduledEventJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import { GuildMember } from '#/structures/guild-member.js';
import type { PartialGuild } from '#/structures/guild.js';
import { ScheduledEvent } from '#/structures/scheduled-event.js';
import type { User } from '#/structures/user.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's scheduled events. Events are never cached. */
export class ScheduledEventManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Fetches a scheduled event with its interested user count. */
  fetch(event: ScheduledEvent.Resolvable): Promise<ScheduledEvent>;
  /** Fetches scheduled events with their interested user counts. */
  fetch(): Promise<Collection<Snowflake, ScheduledEvent>>;
  async fetch(event?: ScheduledEvent.Resolvable) {
    const { guilds } = this.client.api;
    const query = { with_user_count: true };
    if (event !== undefined) {
      const id = Base['~resolveId'](event);
      const data = await guilds.getScheduledEvent(this.#guild.id, id, query);
      return new ScheduledEvent(this.client, data);
    }

    const events = await guilds.getScheduledEvents(this.#guild.id, query);
    return new Collection(events.map((data) => [data.id, new ScheduledEvent(this.client, data)]));
  }

  /**
   * Fetches up to 100 interested users per page. Both collections are keyed by user ID.
   * Set `withMember` to include guild profiles for users who are members.
   */
  async fetchUsers(event: ScheduledEvent.Resolvable, options: ScheduledEvent.UsersOptions = {}) {
    const { withMember, ...page } = options;
    const interested = await this.client.api.guilds.getScheduledEventUsers(
      this.#guild.id,
      Base['~resolveId'](event),
      { ...page, with_member: withMember },
    );
    const users = new Collection<Snowflake, User>();
    const members = new Collection<Snowflake, GuildMember>();
    for (const { user, member } of interested) {
      if (member) {
        const entry = new GuildMember(this.client, { ...member, user }, this.#guild);
        members.set(user.id, entry);
        users.set(user.id, entry.user);
      } else {
        users.set(user.id, this.client.users['~cache'].add(user));
      }
    }
    return { users, members };
  }

  /**
   * Creates a scheduled event.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: ScheduledEvent.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds //
      .createScheduledEvent(this.#guild.id, body, { reason });
    return new ScheduledEvent(this.client, data);
  }

  /**
   * Updates a scheduled event.
   *
   * @returns A new scheduled event object. Existing objects are unchanged.
   */
  async edit(
    event: ScheduledEvent.Resolvable,
    options: ScheduledEvent.EditOptions,
    reason?: string,
  ) {
    const body = Payload.write<RESTPatchAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds //
      .editScheduledEvent(this.#guild.id, Base['~resolveId'](event), body, { reason });
    // Discord omits the interested user count here
    return new ScheduledEvent(this.client, { ...Base['~resolveData'](event), ...data });
  }

  /** Deletes a scheduled event. */
  async delete(event: ScheduledEvent.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .deleteScheduledEvent(this.#guild.id, Base['~resolveId'](event), { reason });
  }
}
