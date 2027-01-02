import type { APIBan, RESTPutAPIGuildBanJSONBody } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import type { PartialGuild } from './guild.js';
import type { User } from './user.js';

export namespace PartialBan {
  /** Partial ban payload from Discord. */
  export type Data = Pick<APIBan, 'user'> & Partial<APIBan>;
}

/** A guild ban with incomplete details. */
export class PartialBan<Data extends PartialBan.Data = PartialBan.Data> extends Base<Data> {
  readonly guild: PartialGuild;
  readonly user: User;

  constructor(client: Client, data: Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
    this.user = client.users[' cache'].add(data.user);
  }

  get id() {
    return this.user.id;
  }
  override toString() {
    return this.user.toString();
  }

  get reason(): Data['reason'] {
    return this[' data'].reason;
  }

  override complete(): this is Ban {
    return this instanceof Ban;
  }

  /** Fetches the complete ban record. */
  async fetch(): Promise<Ban> {
    return this.guild.bans.fetch(this.id);
  }

  /**
   * Lifts the ban so the user can rejoin the guild.
   *
   * @param reason Reason recorded in the audit log.
   */
  async delete(reason?: string) {
    await this.guild.bans.remove(this.id, reason);
  }
}

export namespace Ban {
  /** Ban options, including deletion of recent messages. */
  export type Options = Payload.Body<Pick<RESTPutAPIGuildBanJSONBody, 'delete_message_seconds'>>;
}

/** A user banned from a guild. */
export class Ban extends PartialBan<APIBan> {
  override async fetch() {
    const data = await this.client.api.guilds //
      .getMemberBan(this.guild.id, this.id);
    this[' patch'](data);
    return this;
  }
}
