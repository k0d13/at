import type { APIGuildOnboarding, RESTPutAPIGuildOnboardingJSONBody } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';

export namespace Onboarding {
  /** Onboarding settings. Supplying `prompts` replaces all existing prompts. */
  export type EditOptions = Payload.Body<RESTPutAPIGuildOnboardingJSONBody>;
}

/** The guild's onboarding questions and default channels for new members. */
export class Onboarding extends Base<APIGuildOnboarding> {
  /** ID of the guild these settings apply to. */
  get id() {
    return this['~data'].guild_id;
  }

  get enabled() {
    return this['~data'].enabled;
  }

  /** Determines which channels count towards Discord's minimum channel requirements. */
  get mode() {
    return this['~data'].mode;
  }

  /** IDs of the channels new members start with. */
  get defaultChannelIds() {
    return this['~data'].default_channel_ids;
  }

  /** Onboarding questions, available answers and the roles or channels each answer grants. */
  get prompts() {
    return this['~data'].prompts.map(({ options, ...prompt }) => ({
      ...Payload.read(prompt),
      options: options.map(({ emoji, ...option }) => ({
        ...Payload.read(option),
        emoji: emoji?.id || emoji?.name ? new PartialEmoji(this.client, emoji) : undefined,
      })),
    }));
  }

  get guild() {
    return this.client.guilds['~get']({ id: this.id });
  }

  /** Fetches the guild's current onboarding settings. */
  async fetch() {
    const data = await this.client.api.guilds.getOnboarding(this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Updates the guild's onboarding settings.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new onboarding object. The original is unchanged.
   */
  async edit(options: Onboarding.EditOptions, reason?: string) {
    const body = Payload.write<RESTPutAPIGuildOnboardingJSONBody>(options);
    const data = await this.client.api.guilds.editOnboarding(this.id, body, { reason });
    return this['~copy']()['~patch'](data);
  }
}
