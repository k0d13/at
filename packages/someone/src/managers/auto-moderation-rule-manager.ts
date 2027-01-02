import { Collection } from '@discordjs/collection';
import type {
  RESTPatchAPIAutoModerationRuleJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { AutoModerationRule } from '#/structures/auto-moderation-rule.js';
import { Base } from '#/structures/base.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

/** Manages the guild's Auto Moderation rules. Rules are never cached. */
export class AutoModerationRuleManager extends BaseManager {
  readonly #guild: PartialGuild;

  constructor(guild: PartialGuild) {
    super(guild.client);
    this.#guild = guild;
  }

  /** Fetches an Auto Moderation rule. */
  fetch(rule: AutoModerationRule.Resolvable): Promise<AutoModerationRule>;
  /** Fetches all Auto Moderation rules. */
  fetch(): Promise<Collection<Snowflake, AutoModerationRule>>;
  async fetch(rule?: AutoModerationRule.Resolvable) {
    const { guilds } = this.client.api;
    if (rule !== undefined) {
      const data = await guilds.getAutoModerationRule(this.#guild.id, Base[' resolveId'](rule));
      return new AutoModerationRule(this.client, data);
    }

    const rules = await guilds.getAutoModerationRules(this.#guild.id);
    return new Collection(
      rules.map((data) => [data.id, new AutoModerationRule(this.client, data)]),
    );
  }

  /**
   * Creates an Auto Moderation rule.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: AutoModerationRule.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .createAutoModerationRule(this.#guild.id, body, { reason });
    return new AutoModerationRule(this.client, data);
  }

  /**
   * Updates a rule.
   *
   * @returns A new rule object. Existing objects are unchanged.
   */
  async edit(
    rule: AutoModerationRule.Resolvable,
    options: AutoModerationRule.EditOptions,
    reason?: string,
  ) {
    const body = Payload.write<RESTPatchAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .editAutoModerationRule(this.#guild.id, Base[' resolveId'](rule), body, { reason });
    return new AutoModerationRule(this.client, data);
  }

  /** Deletes a rule. */
  async delete(rule: AutoModerationRule.Resolvable, reason?: string) {
    await this.client.api.guilds //
      .deleteAutoModerationRule(this.#guild.id, Base[' resolveId'](rule), { reason });
  }
}
