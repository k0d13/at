import type {
  APIAutoModerationRule,
  RESTPatchAPIAutoModerationRuleJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace AutoModerationRule {
  /** What a new rule is made from. */
  export type Options = Payload.Body<RESTPostAPIAutoModerationRuleJSONBody>;

  /** What can be changed about a rule. */
  export type EditOptions = Payload.Body<RESTPatchAPIAutoModerationRuleJSONBody>;
}

/** A rule that Discord moderates a guild with. */
export class AutoModerationRule extends BaseSnowflake<APIAutoModerationRule> {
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

  /** What sets it off. */
  get triggerType() {
    return this['~data'].trigger_type;
  }
  get trigger() {
    return Payload.read(this['~data'].trigger_metadata);
  }

  /** What it does when set off. */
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

  /** Fetch the rule again. */
  async fetch() {
    const data = await this.client.api.guilds //
      .getAutoModerationRule(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Change the rule.
   *
   * @param reason Shown in the audit log
   */
  async edit(options: AutoModerationRule.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .editAutoModerationRule(this.guild.id, this.id, body, { reason });
    this['~patch'](data);
    return this;
  }

  /** Delete the rule. */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteAutoModerationRule(this.guild.id, this.id, { reason });
  }
}
