import type {
  APITemplate,
  RESTPatchAPIGuildTemplateJSONBody,
  RESTPostAPIGuildTemplatesJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';

export namespace GuildTemplate {
  /** Guild template creation options. */
  export type Options = Payload.Body<RESTPostAPIGuildTemplatesJSONBody>;

  /** Editable template properties. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildTemplateJSONBody>;
}

/** A snapshot of guild settings, roles and channels that can be used to create another guild. */
export class GuildTemplate extends Base<APITemplate> {
  get id() {
    return this.code;
  }
  override toString() {
    return this.url;
  }

  get code() {
    return this['~data'].code;
  }
  get url() {
    return `https://discord.new/${this.code}`;
  }
  get name() {
    return this['~data'].name;
  }
  get description() {
    return this['~data'].description ?? undefined;
  }

  /** Number of guilds created from this template. */
  get uses() {
    return this['~data'].usage_count;
  }

  /** Whether the guild has changed since the last template sync. */
  get outdated() {
    return this['~data'].is_dirty ?? false;
  }

  /** Guild snapshot captured at the last sync. */
  get snapshot() {
    return Payload.read(this['~data'].serialized_source_guild);
  }

  get createdAt() {
    return new Date(this['~data'].created_at);
  }
  get syncedAt() {
    return new Date(this['~data'].updated_at);
  }

  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].source_guild_id });
  }
  get creator() {
    return this.client.users['~get'](this['~data'].creator);
  }

  /** Fetches the latest template data. */
  async fetch() {
    const data = await this.client.api.guilds.getTemplate(this.code);
    this['~patch'](data);
    return this;
  }

  /**
   * Updates the template's name or description.
   *
   * @returns A new template object. The original is unchanged.
   */
  async edit(options: GuildTemplate.EditOptions) {
    const body = Payload.write<RESTPatchAPIGuildTemplateJSONBody>(options);
    const data = await this.client.api.guilds //
      .editTemplate(this.guild.id, this.code, body);
    return this['~copy']()['~patch'](data);
  }

  /**
   * Synchronises the template with the guild's current configuration.
   *
   * @returns A new template object. The original is unchanged.
   */
  async sync() {
    const data = await this.client.api.guilds.syncTemplate(this.guild.id, this.code);
    return this['~copy']()['~patch'](data);
  }

  /** Deletes the template. */
  async delete() {
    await this.client.api.guilds.deleteTemplate(this.guild.id, this.code);
  }
}
