import type {
  APIGuildWelcomeScreen,
  RESTPatchAPIGuildWelcomeScreenJSONBody,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';
import type { PartialGuild } from './guild.js';

export namespace WelcomeScreen {
  /** What can be changed about a welcome screen. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildWelcomeScreenJSONBody>;
}

/** What new members of a guild see first, with up to five channels to look at. */
export class WelcomeScreen extends Base<APIGuildWelcomeScreen> {
  readonly guild: PartialGuild;

  constructor(client: Client, data: APIGuildWelcomeScreen, guild: PartialGuild) {
    super(client, data);
    this.guild = guild;
  }

  /** The id of the guild it is for. */
  get id() {
    return this.guild.id;
  }

  get description() {
    return this['~data'].description ?? undefined;
  }

  get channels() {
    return this['~data'].welcome_channels.map(
      ({ channel_id, description, emoji_id: id, emoji_name: name }) => ({
        channel: this.client.channels['~get']({ id: channel_id, guild_id: this.guild.id }),
        description,
        emoji: id || name ? new PartialEmoji(this.client, { id, name }) : undefined,
      }),
    );
  }

  /** Fetch the welcome screen again. */
  async fetch() {
    const data = await this.client.api.guilds.getWelcomeScreen(this.guild.id);
    this['~patch'](data);
    return this;
  }

  /**
   * Change the welcome screen.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: WelcomeScreen.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildWelcomeScreenJSONBody>(options);
    const data = await this.client.api.guilds.editWelcomeScreen(this.guild.id, body, { reason });
    return this['~copy']()['~patch'](data);
  }
}
