import type { BaseImageURLOptions } from '@discordjs/rest';
import type { GatewayActivity } from 'discord-api-types/v10';
import { Base } from './base.js';
import { PartialEmoji } from './emoji.js';

/** Something a user is doing, such as playing a game, or their custom status. */
export class Activity extends Base<GatewayActivity> {
  /** Activity ID. Different users can have activities with the same ID. */
  get id() {
    return this[' data'].id;
  }
  override toString() {
    return this.name;
  }

  get type() {
    return this[' data'].type;
  }

  /** Activity name, such as the game's title. The text of a custom status is in `state`. */
  get name() {
    return this[' data'].name;
  }

  /** First line of text below the name, such as a song title. */
  get details() {
    return this[' data'].details ?? undefined;
  }

  /** Link opened by clicking `details`. */
  get detailsUrl() {
    return this[' data'].details_url ?? undefined;
  }

  /** Second line of text below the name, or the text of a custom status. */
  get state() {
    return this[' data'].state ?? undefined;
  }

  /** Link opened by clicking `state`. */
  get stateUrl() {
    return this[' data'].state_url ?? undefined;
  }

  /** Which field the member list shows as the user's status. */
  get statusDisplayType() {
    return this[' data'].status_display_type ?? undefined;
  }

  /** Stream URL of a streaming activity. */
  get url() {
    return this[' data'].url ?? undefined;
  }

  /** Emoji of a custom status, if any. */
  get emoji() {
    const { emoji } = this[' data'];
    return emoji ? new PartialEmoji(this.client, { ...emoji, id: emoji.id ?? null }) : undefined;
  }

  /** Application that provides the activity, if any. */
  get applicationId() {
    return this[' data'].application_id;
  }

  /** Time when the activity was added to the user's session. */
  get createdAt() {
    return new Date(this[' data'].created_at);
  }

  get startedAt() {
    const start = this[' data'].timestamps?.start;
    return start ? new Date(start) : undefined;
  }

  /** Time when the activity ends, such as the end of a song. */
  get endsAt() {
    const end = this[' data'].timestamps?.end;
    return end ? new Date(end) : undefined;
  }

  /** Party the user is in, with its current and maximum size when known. */
  get party() {
    const { party } = this[' data'];
    if (!party) return undefined;

    const { id, size: [size, maxSize] = [] } = party;
    return { id, size, maxSize };
  }

  /** Text shown when hovering over the large image. */
  get largeText() {
    return this[' data'].assets?.large_text;
  }

  /** Text shown when hovering over the small image. */
  get smallText() {
    return this[' data'].assets?.small_text;
  }

  /** Link opened by clicking the large image. */
  get largeUrl() {
    return this[' data'].assets?.large_url;
  }

  /** Link opened by clicking the small image. */
  get smallUrl() {
    return this[' data'].assets?.small_url;
  }

  /** Returns the large image URL, if available. */
  largeImageUrl(options?: BaseImageURLOptions) {
    return this.#imageUrl(this[' data'].assets?.large_image, options);
  }

  /** Returns the small image URL, if available. */
  smallImageUrl(options?: BaseImageURLOptions) {
    return this.#imageUrl(this[' data'].assets?.small_image, options);
  }

  /** Returns the URL of the banner shown on game invites, if available. */
  inviteCoverImageUrl(options?: BaseImageURLOptions) {
    return this.#imageUrl(this[' data'].assets?.invite_cover_image, options);
  }

  // A prefix marks images hosted outside the application's own assets
  #imageUrl(image: string | undefined, options?: BaseImageURLOptions) {
    if (!image) return undefined;
    if (image.startsWith('mp:')) return `https://media.discordapp.net/${image.slice(3)}`;
    if (image.startsWith('spotify:')) return `https://i.scdn.co/image/${image.slice(8)}`;

    const { applicationId } = this;
    if (!applicationId || image.includes(':')) return undefined;
    return this.client.rest.cdn.appAsset(applicationId, image, options);
  }
}
