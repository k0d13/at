import type { GatewayAutoModerationActionExecutionDispatchData } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { PartialAutoModerationRule } from './auto-moderation-rule.js';
import { Base } from './base.js';
import { PartialGuildMember } from './guild-member.js';
import { PartialMessage } from './message.js';

/** One thing a rule did as someone set it off. A rule with several actions does each of them. */
export class AutoModerationExecution extends Base<GatewayAutoModerationActionExecutionDispatchData> {
  /** The id of the rule, as these have none of their own. */
  get id() {
    return this['~data'].rule_id;
  }

  /** What was done. */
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

  /** Who set it off. */
  get user() {
    return this.client.users['~get']({ id: this['~data'].user_id });
  }
  get member() {
    const { guild } = this;
    const id = this['~data'].user_id;
    const cached = guild.complete() ? guild.members.cache.get(id) : undefined;
    return cached ?? new PartialGuildMember(this.client, { user: { id } }, guild);
  }

  /** Where it was. Undefined if it was not in a channel, such as in their profile. */
  get channel() {
    const { channel_id: id, guild_id } = this['~data'];
    return id ? this.client.channels['~getText']({ id, guild_id }) : undefined;
  }

  /** What set it off. Undefined if it was blocked, or was not a message. */
  get message() {
    const { message_id: id, channel_id, guild_id } = this['~data'];
    if (!id || !channel_id) return undefined;
    return new PartialMessage(this.client, { id, channel_id, guild_id });
  }

  /** The alert Discord sent. Undefined for any other action. */
  get alert() {
    const { alert_system_message_id: id, action, guild_id } = this['~data'];
    const channel_id = action.metadata?.channel_id;
    if (!id || !channel_id) return undefined;
    return new PartialMessage(this.client, { id, channel_id, guild_id });
  }

  /** What they wrote. Empty without the `MessageContent` intent. */
  get content() {
    return this['~data'].content;
  }

  /** The part of `content` that set it off, which needs the same intent. */
  get matchedContent() {
    return this['~data'].matched_content ?? undefined;
  }

  /** The word or phrase in the rule that it matched. */
  get matchedKeyword() {
    return this['~data'].matched_keyword ?? undefined;
  }
}
