import { formatEmoji } from '@discordjs/formatters';
import type { EmojiURLOptions } from '@discordjs/rest';
import type {
  APIEmoji,
  RESTPatchAPIGuildEmojiJSONBody,
  RESTPostAPIApplicationEmojiJSONBody,
  RESTPostAPIGuildEmojiJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { Payload } from '#/utils/payload.js';
import { Application } from './application.js';
import { Base } from './base.js';
import type { PartialGuild } from './guild.js';

export namespace PartialEmoji {
  /** Discord's emoji, which may be a standard one with no id. */
  export type Data = APIEmoji;
}

/** A standard or custom emoji, which may only be known from where it was used. */
export class PartialEmoji<Data extends PartialEmoji.Data = PartialEmoji.Data> extends Base<Data> {
  /** Unknown where the emoji was only used, as it can be from anywhere. */
  readonly owner: PartialGuild | Application | undefined;

  constructor(client: Client, data: Data, owner?: PartialGuild | Application) {
    super(client, data);
    this.owner = owner;
  }

  /** A standard emoji has no id, so this is the character itself. */
  get id(): string {
    return this['~data'].id ?? this['~data'].name ?? '';
  }

  override toString(): string {
    const { id, name, animated } = this['~data'];
    if (!id) return name ?? '';
    return formatEmoji({ id, name: name ?? '_', animated: animated ?? false });
  }

  get custom() {
    return this['~data'].id !== null;
  }

  /** Null if it is custom and has since been deleted. */
  get name(): Data['name'] {
    return this['~data'].name;
  }
  get animated() {
    return this['~data'].animated ?? false;
  }

  /**
   * Get the URL of its image.
   *
   * @returns Undefined for a standard emoji, which is only text
   */
  imageUrl(options?: EmojiURLOptions) {
    if (!this.custom) return undefined;
    return this.client.rest.cdn.emoji(this.id, options ?? { animated: this.animated });
  }

  /** How Discord wants it for reactions. */
  get identifier() {
    return this.custom ? `${this.name ?? '_'}:${this.id}` : this.id;
  }

  override complete(): this is Emoji {
    return this instanceof Emoji;
  }

  /**
   * Fetch the whole emoji from its guild or application.
   *
   * @throws If its owner is not known
   */
  async fetch(): Promise<Emoji> {
    if (!this.owner) throw new Error('Only an emoji with a known owner can be fetched');
    return this.owner.fetchEmoji(this.id);
  }

  static '~resolveIdentifier'(emoji: Emoji.Resolvable) {
    return typeof emoji === 'string' ? emoji : emoji.identifier;
  }
}

export namespace Emoji {
  /** Discord's custom emoji, which always has an id and a name. */
  export type Data = APIEmoji & { id: Snowflake; name: string };

  /** An emoji, or the string Discord takes for it in reactions. */
  export type Resolvable = string | PartialEmoji;

  /** A new guild emoji. The image is a data URI, such as `data:image/png;base64,...` */
  export type Options = Payload.Body<RESTPostAPIGuildEmojiJSONBody>;

  /** A new application emoji. */
  export type ApplicationOptions = Payload.Body<RESTPostAPIApplicationEmojiJSONBody>;

  /** What to change on an emoji. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildEmojiJSONBody>;
}

/** A custom emoji that belongs to a guild or an application. */
export class Emoji extends PartialEmoji<Emoji.Data> {
  declare readonly owner: PartialGuild | Application;

  constructor(client: Client, data: Emoji.Data, owner: PartialGuild | Application) {
    super(client, data, owner);
  }

  get roleIds() {
    return this['~data'].roles ?? [];
  }
  get managed() {
    return this['~data'].managed ?? false;
  }
  get available() {
    return this['~data'].available ?? true;
  }

  get creator() {
    const { user } = this['~data'];
    return user && this.client.users['~get'](user);
  }

  override async fetch() {
    const { api } = this.client;
    const data =
      this.owner instanceof Application
        ? await api.applications.getEmoji(this.owner.id, this.id)
        : await api.guilds.getEmoji(this.owner.id, this.id);
    this['~patch'](data as Emoji.Data);
    return this;
  }

  /**
   * Change the emoji.
   * An application's emojis have no roles or audit log.
   *
   * @param reason Shown in the audit log
   * @returns A new object, as this one stays as it was
   */
  async edit(options: Emoji.EditOptions, reason?: string) {
    const { api } = this.client;
    const body = Payload.write<RESTPatchAPIGuildEmojiJSONBody>(options);
    const data =
      this.owner instanceof Application
        ? await api.applications.editEmoji(this.owner.id, this.id, body)
        : await api.guilds.editEmoji(this.owner.id, this.id, body, { reason });
    return this['~copy']()['~patch'](data as Emoji.Data);
  }

  /** Delete the emoji. */
  async delete(reason?: string) {
    const { api } = this.client;
    if (this.owner instanceof Application) {
      await api.applications.deleteEmoji(this.owner.id, this.id);
    } else {
      await api.guilds.deleteEmoji(this.owner.id, this.id, { reason });
    }
  }
}
