import type {
  APIAutoModerationRule,
  RESTPatchAPIAutoModerationRuleJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace PartialAutoModerationRule {
  /** The least that is known of a rule: its id, its guild and what sets it off. */
  export type Data = Pick<APIAutoModerationRule, 'id' | 'guild_id' | 'trigger_type'> &
    Partial<APIAutoModerationRule>;
}

/** An auto moderation rule with only some of its data, such as one that was set off. */
export class PartialAutoModerationRule<
  Data extends PartialAutoModerationRule.Data = PartialAutoModerationRule.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return this['~data'].name ?? this.id;
  }

  get name(): Data['name'] {
    return this['~data'].name;
  }

  /** What sets it off. */
  get triggerType() {
    return this['~data'].trigger_type;
  }

  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].guild_id });
  }

  override complete(): this is AutoModerationRule {
    return this instanceof AutoModerationRule;
  }

  /** Fetch the whole rule. */
  async fetch(): Promise<AutoModerationRule> {
    return this.guild.fetchAutoModerationRule(this.id);
  }

  /**
   * Change the rule.
   *
   * @param reason Shown in the audit log
   * @returns A new object if this was not complete
   */
  async edit(
    options: AutoModerationRule.EditOptions,
    reason?: string,
  ): Promise<AutoModerationRule> {
    const body = Payload.write<RESTPatchAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .editAutoModerationRule(this.guild.id, this.id, body, { reason });
    return this.complete() ? this['~patch'](data) : new AutoModerationRule(this.client, data);
  }

  /** Delete the rule. */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteAutoModerationRule(this.guild.id, this.id, { reason });
  }
}

export namespace AutoModerationRule {
  /** What a new rule is made from. */
  export type Options = Payload.Body<RESTPostAPIAutoModerationRuleJSONBody>;

  /** What can be changed about a rule. */
  export type EditOptions = Payload.Body<RESTPatchAPIAutoModerationRuleJSONBody>;
}

/** A rule that Discord moderates a guild with. */
export class AutoModerationRule extends PartialAutoModerationRule<APIAutoModerationRule> {
  get enabled() {
    return this['~data'].enabled;
  }
  get eventType() {
    return this['~data'].event_type;
  }

  /** What it looks for, which depends on the type. */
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

  get creator() {
    return this.client.users['~get']({ id: this['~data'].creator_id });
  }

  /** Fetch the rule again. */
  override async fetch() {
    const data = await this.client.api.guilds //
      .getAutoModerationRule(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }
}
