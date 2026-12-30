import type {
  APITemplate,
  RESTPatchAPIGuildTemplateJSONBody,
  RESTPostAPIGuildTemplatesJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';

export namespace GuildTemplate {
  /** What a new template is made from. */
  export type Options = Payload.Body<RESTPostAPIGuildTemplatesJSONBody>;

  /** What can be changed about a template. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildTemplateJSONBody>;
}

/** A copy of a guild's settings, roles and channels, which others can make a guild from. */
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

  /** How many guilds have been made from it. */
  get uses() {
    return this['~data'].usage_count;
  }

  /** Whether the guild has changed since the template was last synced. */
  get outdated() {
    return this['~data'].is_dirty ?? false;
  }

  /** The guild as it was when the template was last synced. */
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

  /** Fetch the template again. */
  async fetch() {
    const data = await this.client.api.guilds.getTemplate(this.code);
    this['~patch'](data);
    return this;
  }

  /**
   * Change the name or description.
   *
   * @returns A new object, as this one stays as it was
   */
  async edit(options: GuildTemplate.EditOptions) {
    const body = Payload.write<RESTPatchAPIGuildTemplateJSONBody>(options);
    const data = await this.client.api.guilds //
      .editTemplate(this.guild.id, this.code, body);
    return this['~copy']()['~patch'](data);
  }

  /**
   * Update the template to how the guild is now.
   *
   * @returns A new object, as this one stays as it was
   */
  async sync() {
    const data = await this.client.api.guilds.syncTemplate(this.guild.id, this.code);
    return this['~copy']()['~patch'](data);
  }

  /** Delete the template. */
  async delete() {
    await this.client.api.guilds.deleteTemplate(this.guild.id, this.code);
  }
}
