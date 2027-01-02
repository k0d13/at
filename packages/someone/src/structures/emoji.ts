import { formatEmoji } from '@discordjs/formatters';
import type { EmojiURLOptions } from '@discordjs/rest';
import type {
  APIEmoji,
  APIMessageComponentEmoji,
  RESTPatchAPIApplicationEmojiJSONBody,
  RESTPatchAPIGuildEmojiJSONBody,
  RESTPostAPIApplicationEmojiJSONBody,
  RESTPostAPIGuildEmojiJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { UnknownEmojiOwnerError } from '#/errors/unknown-emoji-owner-error.js';
import type { Payload } from '#/utils/payload.js';
import { Application } from './application.js';
import { Base } from './base.js';
import type { PartialGuild } from './guild.js';

export namespace PartialEmoji {
  /** Discord emoji payload. Standard Unicode emojis have no Discord ID. */
  export type Data = APIEmoji;
}

/** A Unicode or custom emoji, possibly with only the data available from a reaction. */
export class PartialEmoji<Data extends PartialEmoji.Data = PartialEmoji.Data> extends Base<Data> {
  /** Guild or application that owns the emoji, if known. */
  readonly owner: PartialGuild | Application | undefined;

  constructor(client: Client, data: Data, owner?: PartialGuild | Application) {
    super(client, data);
    this.owner = owner;
  }

  /** Discord ID for a custom emoji or the character itself for a Unicode emoji. */
  get id(): string {
    return this[' data'].id ?? this[' data'].name ?? '';
  }

  override toString(): string {
    const { id, name, animated } = this[' data'];
    if (!id) return name ?? '';
    return formatEmoji({ id, name: name ?? '_', animated: animated ?? false });
  }

  /** Returns the emoji as buttons, menus and polls accept it. */
  toJSON(): APIMessageComponentEmoji {
    const { id, name, animated } = this[' data'];
    return { id: id ?? undefined, name: name ?? undefined, animated };
  }

  get custom() {
    return this[' data'].id !== null;
  }

  /** Emoji name, or `null` for a deleted custom emoji. */
  get name(): Data['name'] {
    return this[' data'].name;
  }
  /** Whether the emoji must be wrapped in colons. */
  get requireColons() {
    return this[' data'].require_colons;
  }

  get animated() {
    return this[' data'].animated ?? false;
  }

  /**
   * Returns the custom emoji image URL.
   *
   * @returns `undefined` for a Unicode emoji.
   */
  imageUrl(options?: EmojiURLOptions) {
    if (!this.custom) return undefined;
    return this.client.rest.cdn.emoji(this.id, options ?? { animated: this.animated });
  }

  /** Emoji identifier formatted for Discord's reaction endpoints. */
  get identifier() {
    return this.custom ? `${this.name ?? '_'}:${this.id}` : this.id;
  }

  override complete(): this is Emoji {
    return this instanceof Emoji;
  }

  /**
   * Fetches the complete emoji from its guild or application.
   *
   * @throws If the emoji's owner is unknown.
   */
  async fetch(): Promise<Emoji> {
    if (!this.owner)
      throw new UnknownEmojiOwnerError({
        emojiId: this.id,
        name: this.name,
      });
    return this.owner instanceof Application
      ? this.owner.emojis.fetch(this)
      : this.owner.emojis.fetch(this, { force: true });
  }

  static ' resolveIdentifier'(emoji: Emoji.Resolvable) {
    return typeof emoji === 'string' ? emoji : emoji.identifier;
  }
}

export namespace Emoji {
  /** Custom emoji payload with an ID and a name. */
  export type Data = APIEmoji & { id: Snowflake; name: string };

  /** Emoji instance or reaction identifier accepted by Discord. */
  export type Resolvable = string | PartialEmoji;

  /** Guild emoji creation options. Supply the image as its contents or a data URI. */
  export type Options = Payload.Body<RESTPostAPIGuildEmojiJSONBody, 'image'>;

  /** Application emoji creation options. Supply the image as its contents or a data URI. */
  export type ApplicationOptions = Payload.Body<RESTPostAPIApplicationEmojiJSONBody, 'image'>;

  /** Editable application emoji properties. */
  export type ApplicationEditOptions = Payload.Body<RESTPatchAPIApplicationEmojiJSONBody>;

  /** Editable emoji properties. */
  export type EditOptions = Payload.Body<RESTPatchAPIGuildEmojiJSONBody>;
}

/** A custom emoji owned by a guild or application. */
export class Emoji extends PartialEmoji<Emoji.Data> {
  declare readonly owner: PartialGuild | Application;

  constructor(client: Client, data: Emoji.Data, owner: PartialGuild | Application) {
    super(client, data, owner);
  }

  get roleIds() {
    return this[' data'].roles ?? [];
  }
  get managed() {
    return this[' data'].managed ?? false;
  }
  get available() {
    return this[' data'].available ?? true;
  }

  get creator() {
    const { user } = this[' data'];
    return user && this.client.users[' get'](user);
  }

  override async fetch() {
    const { api } = this.client;
    const data =
      this.owner instanceof Application
        ? await api.applications.getEmoji(this.owner.id, this.id)
        : await api.guilds.getEmoji(this.owner.id, this.id);
    this[' patch'](data as Emoji.Data);
    return this;
  }

  /**
   * Updates the emoji. Application emojis have no role restrictions or audit log.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new emoji object. The original is unchanged.
   */
  async edit(options: Emoji.EditOptions, reason?: string) {
    if (this.owner instanceof Application) return this.owner.emojis.edit(this, options);
    return this.owner.emojis.edit(this, options, reason);
  }

  /** Deletes the emoji. */
  async delete(reason?: string) {
    if (this.owner instanceof Application) return this.owner.emojis.delete(this);
    return this.owner.emojis.delete(this, reason);
  }
}
