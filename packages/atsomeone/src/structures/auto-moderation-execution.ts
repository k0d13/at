import type { GatewayAutoModerationActionExecutionDispatchData } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { PartialAutoModerationRule } from './auto-moderation-rule.js';
import { Base } from './base.js';
import { PartialGuildMember } from './guild-member.js';

/** A single Auto Moderation action. A rule can emit multiple actions for the same trigger. */
export class AutoModerationExecution extends Base<GatewayAutoModerationActionExecutionDispatchData> {
  /** ID of the triggering rule. Executions have no separate ID. */
  get id() {
    return this['~data'].rule_id;
  }

  /** Action taken by Discord. */
  get action() {
    return Payload.read(this['~data'].action);
  }

  get guild() {
    return this.client.guilds['~get']({ id: this['~data'].guild_id });
  }
  get rule() {
    const { rule_id: id, guild_id, rule_trigger_type: trigger_type } = this['~data'];
    return new PartialAutoModerationRule(this.client, { id, guild_id, trigger_type });
  }

  /** User who triggered the rule. */
  get user() {
    return this.client.users['~get']({ id: this['~data'].user_id });
  }
  get member() {
    const { guild } = this;
    const id = this['~data'].user_id;
    const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
    return cached ?? new PartialGuildMember(this.client, { user: { id } }, guild);
  }

  /** Channel where the rule triggered, or `undefined` for a profile change. */
  get channel() {
    const { channel_id: id, guild_id } = this['~data'];
    return id ? this.client.channels['~getText']({ id, guild_id }) : undefined;
  }

  /** Message that triggered the rule, if Discord created one. */
  get message() {
    const { message_id: id, channel_id, guild_id } = this['~data'];
    if (!id || !channel_id) return undefined;
    return this.client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id);
  }

  /** Alert message sent by Discord, or `undefined` for other actions. */
  get alert() {
    const { alert_system_message_id: id, action, guild_id } = this['~data'];
    const channel_id = action.metadata?.channel_id;
    if (!id || !channel_id) return undefined;
    return this.client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id);
  }

  /** Submitted content. Empty without the `MessageContent` intent. */
  get content() {
    return this['~data'].content;
  }

  /** Matching portion of `content`. Requires the `MessageContent` intent. */
  get matchedContent() {
    return this['~data'].matched_content ?? undefined;
  }

  /** Keyword or phrase that matched the content. */
  get matchedKeyword() {
    return this['~data'].matched_keyword ?? undefined;
  }
}
