import type { APIBan } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import type { PartialGuild } from './guild.js';
import { Resource } from './resource.js';
import type { User } from './user.js';

export namespace PartialBan {
  export type Data = Pick<APIBan, 'user'> & Partial<APIBan>;
}

export class PartialBan<D extends PartialBan.Data = PartialBan.Data> extends Resource<D> {
  readonly guild: PartialGuild;
  readonly user: User;

  constructor(client: Client, data: D, guild: PartialGuild) {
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

  get reason(): D['reason'] {
    return this['~data'].reason;
  }

  complete(): this is Ban {
    return this instanceof Ban;
  }

  async fetch(): Promise<Ban> {
    return this.guild.fetchBan(this.id);
  }

  async remove(reason?: string) {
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
