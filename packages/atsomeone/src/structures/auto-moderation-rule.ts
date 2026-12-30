import type {
  APIAutoModerationRule,
  RESTPatchAPIAutoModerationRuleJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
} from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

export namespace PartialAutoModerationRule {
  /** Minimum rule data, including its ID, guild and trigger type. */
  export type Data = Pick<APIAutoModerationRule, 'id' | 'guild_id' | 'trigger_type'> &
    Partial<APIAutoModerationRule>;
}

/** Partial Auto Moderation rule, such as the rule referenced by an execution event. */
export class PartialAutoModerationRule<
  Data extends PartialAutoModerationRule.Data = PartialAutoModerationRule.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return this['~data'].name ?? this.id;
  }

  get name(): Data['name'] {
    return this['~data'].name;
  }

  /** Trigger type for the rule. */
  get triggerType() {
    return this['~data'].trigger_type;
  }

  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].guild_id });
  }

  override complete(): this is AutoModerationRule {
    return this instanceof AutoModerationRule;
  }

  /** Fetches the complete Auto Moderation rule. */
  async fetch(): Promise<AutoModerationRule> {
    return this.guild.fetchAutoModerationRule(this.id);
  }

  /**
   * Updates the rule.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new rule object. The original is unchanged.
   */
  async edit(
    options: AutoModerationRule.EditOptions,
    reason?: string,
  ): Promise<AutoModerationRule> {
    const body = Payload.write<RESTPatchAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .editAutoModerationRule(this.guild.id, this.id, body, { reason });
    return new AutoModerationRule(this.client, data);
  }

  /** Deletes the rule. */
  async delete(reason?: string) {
    await this.client.api.guilds //
      .deleteAutoModerationRule(this.guild.id, this.id, { reason });
  }
}

export namespace AutoModerationRule {
  /** Configuration for a new Auto Moderation rule. */
  export type Options = Payload.Body<RESTPostAPIAutoModerationRuleJSONBody>;

  /** Editable Auto Moderation rule properties. */
  export type EditOptions = Payload.Body<RESTPatchAPIAutoModerationRuleJSONBody>;
}

/** An Auto Moderation rule enforced by Discord in a guild. */
export class AutoModerationRule extends PartialAutoModerationRule<APIAutoModerationRule> {
  get enabled() {
    return this['~data'].enabled;
  }
  get eventType() {
    return this['~data'].event_type;
  }

  /** Trigger settings specific to the rule's trigger type. */
  get trigger() {
    return Payload.read(this['~data'].trigger_metadata);
  }

  /** Actions Discord takes when the rule matches. */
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

  /** Fetches the latest rule data. */
  override async fetch() {
    const data = await this.client.api.guilds //
      .getAutoModerationRule(this.guild.id, this.id);
    this['~patch'](data);
    return this;
  }
}
