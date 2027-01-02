import { Collection } from '@discordjs/collection';
import type { RESTPostAPIChannelInviteJSONBody } from 'discord-api-types/v10';
import { Base } from '#/structures/base.js';
import type { Channel } from '#/structures/channels/channel.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Invite, type PartialInvite } from '#/structures/invite.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's invites. Invites are never cached. */
export class InviteManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /**
   * Fetches the guild's invites with their use counts, keyed by code. Use `client.fetchInvite` for
   * one invite from any guild.
   */
  async fetch() {
    const invites = await this.client.api.guilds.getInvites(this.#guild.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  /**
   * Creates an invite to a channel.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(channel: Channel.Resolvable, options: Invite.Options = {}, reason?: string) {
    const body = Payload.write<RESTPostAPIChannelInviteJSONBody>(options);
    const data = await this.client.api.channels //
      .createInvite(Base[' resolveId'](channel), body, { reason });
    return new Invite(this.client, data);
  }

  /** Deletes an invite. */
  async delete(invite: string | PartialInvite, reason?: string) {
    await this.client.api.invites.delete(Base[' resolveId'](invite), { reason });
  }
}
