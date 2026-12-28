import type { Client } from '#/client/client.js';
import { Guild, PartialGuild } from '#/resources/guild.js';
import { Manager } from './manager.js';

export class GuildManager extends Manager<Guild, PartialGuild> {
  constructor(client: Client) {
    super(client, client['~limits'].guilds);
  }

  protected '~idOf'(data: Guild.Data) {
    return data.id;
  }
  protected '~create'(data: Guild.Data) {
    return new Guild(this.client, data);
  }

  // The cached one, or else a partial of what is known
  '~get'(data: PartialGuild.Data): Guild | PartialGuild {
    return this.cache.get(data.id) ?? new PartialGuild(this.client, data);
  }

  async fetch(resolvable: Guild.Resolvable) {
    return this['~add'](await this.client.api.guilds.get(this.resolveId(resolvable)));
  }
}
