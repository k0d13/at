import type {
  APIAutoModerationRule,
  RESTPatchAPIAutoModerationRuleJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Resource } from './resource.js';

export namespace AutoModerationRule {
  export type Options = Payload.Body<RESTPostAPIAutoModerationRuleJSONBody>;
  export type EditOptions = Payload.Body<RESTPatchAPIAutoModerationRuleJSONBody>;
}

export class AutoModerationRule extends Resource<APIAutoModerationRule> {
  get id() {
    return this['~data'].id;
  }
  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get enabled() {
    return this['~data'].enabled;
  }
  get eventType() {
    return this['~data'].event_type;
  }

  // What sets it off, and what it does then
  get triggerType() {
    return this['~data'].trigger_type;
  }
  get trigger() {
    return Payload.read(this['~data'].trigger_metadata);
  }
  get actions() {
    return Payload.read(this['~data'].actions);
  }

  get exemptRoleIds() {
    return this['~data'].exempt_roles;
  }
  get exemptChannelIds() {
    return this['~data'].exempt_channels;
  }

  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].guild_id });
  }
  get creator() {
    return this.client.users['~get']({ id: this['~data'].creator_id });
  }

  complete() {
    return true;
  }

  async fetch() {
    const data = await this.client.api.guilds //
      .getAutoModerationRule(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }

  async edit(options: AutoModerationRule.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .editAutoModerationRule(this.guild.id, this.id, body, { reason });
    this['~patch'](data);
    return this;
  }

  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteAutoModerationRule(this.guild.id, this.id, { reason });
  }
}
