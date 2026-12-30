import type { APIGuildOnboarding, RESTPutAPIGuildOnboardingJSONBody } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';

export namespace Onboarding {
  /** What can be changed about onboarding. Prompts replace all of those there are. */
  export type EditOptions = Payload.Body<RESTPutAPIGuildOnboardingJSONBody>;
}

/** What new members of a guild are asked, and the channels they start with. */
export class Onboarding extends Base<APIGuildOnboarding> {
  /** The id of the guild it is for. */
  get id() {
    return this['~data'].guild_id;
  }

  get enabled() {
    return this['~data'].enabled;
  }

  /** Which channels count towards how many Discord requires. */
  get mode() {
    return this['~data'].mode;
  }

  /** The channels every new member starts with. */
  get defaultChannelIds() {
    return this['~data'].default_channel_ids;
  }

  /** The questions, each with its options and what picking one gives. */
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

  /** Fetch the onboarding again. */
  async fetch() {
    const data = await this.client.api.guilds.getOnboarding(this.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Change the onboarding.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Onboarding.EditOptions, reason?: string) {
    const body = Payload.write<RESTPutAPIGuildOnboardingJSONBody>(options);
    const data = await this.client.api.guilds.editOnboarding(this.id, body, { reason });
    return this['~copy']()['~patch'](data);
  }
}
