import type { APIBan } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Base } from './base.js';
import type { PartialGuild } from './guild.js';
import type { User } from './user.js';

export namespace PartialBan {
  export type Data = Pick<APIBan, 'user'> & Partial<APIBan>;
}

export class PartialBan<Data extends PartialBan.Data = PartialBan.Data> extends Base<Data> {
  readonly guild: PartialGuild;
  readonly user: User;

  constructor(client: Client, data: Data, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
    this.user = client.users['~add'](data.user);
  }

  get id() {
    return this.user.id;
  }
  override toString() {
    return this.user.toString();
  }

  get reason(): Data['reason'] {
    return this['~data'].reason;
  }

  override complete(): this is Ban {
    return this instanceof Ban;
  }

  async fetch(): Promise<Ban> {
    return this.guild.fetchBan(this.id);
  }

  async delete(reason?: string) {
    await this.guild.unban(this.id, reason);
  }
}

export class Ban extends PartialBan<APIBan> {
  override async fetch() {
    const data = await this.client.api.guilds //
      .getMemberBan(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }
}
