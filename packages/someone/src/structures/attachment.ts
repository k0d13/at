import { type APIAttachment, AttachmentFlags } from 'discord-api-types/v10';
import { AttachmentFlagsBitField } from '#/utils/bit-fields/attachment-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { BaseSnowflake } from './base-snowflake.js';

/** A file attached to a message or uploaded through a command or modal. */
export class Attachment extends BaseSnowflake<APIAttachment> {
  override toString() {
    return this.url;
  }
  /** Original Discord attachment payload. Pass it when editing a message to keep the file. */
  toJSON() {
    return this[' data'];
  }

  get filename() {
    return this[' data'].filename;
  }

  /** Original name of the file, if Discord removed special characters from `filename`. */
  get title() {
    return this[' data'].title;
  }

  /** Alt text for the file. */
  get description() {
    return this[' data'].description;
  }

  /** Media type of the file, such as `image/png`. */
  get contentType() {
    return this[' data'].content_type;
  }

  /** File size in bytes. */
  get size() {
    return this[' data'].size;
  }

  /** Signed URL of the file. It expires, so download the file to keep it. */
  get url() {
    return this[' data'].url;
  }

  /** URL of the file through Discord's media proxy. Only for images, videos and audio. */
  get proxyUrl() {
    return this[' data'].proxy_url;
  }

  /** Width in pixels, for images and videos. */
  get width() {
    return this[' data'].width ?? undefined;
  }

  /** Height in pixels, for images and videos. */
  get height() {
    return this[' data'].height ?? undefined;
  }

  /** ThumbHash to show while an image or video loads. */
  get placeholder() {
    return this[' data'].placeholder;
  }
  get placeholderVersion() {
    return this[' data'].placeholder_version;
  }

  /** Length in seconds, for audio and videos. */
  get duration() {
    return this[' data'].duration_secs;
  }

  /** Base64-encoded waveform of a voice message. */
  get waveform() {
    return this[' data'].waveform;
  }

  /** Whether Discord removes the file after a while. */
  get ephemeral() {
    return this[' data'].ephemeral ?? false;
  }

  get flags() {
    return new AttachmentFlagsBitField(this[' data'].flags);
  }

  /** Whether the file is hidden until clicked. */
  get spoiler() {
    // Bots mark spoilers through the filename
    return this.flags.has(AttachmentFlags.IsSpoiler) || this.filename.startsWith('SPOILER_');
  }

  /** Users who were in the stream that a clip was taken from. */
  get clipParticipants() {
    return (this[' data'].clip_participants ?? []).map((user) => this.client.users[' get'](user));
  }

  get clipCreatedAt() {
    const created = this[' data'].clip_created_at;
    return created ? new Date(created) : undefined;
  }

  /** Application shown in a clip, if Discord recognised it. */
  get application() {
    return Payload.read(this[' data'].application) ?? undefined;
  }
}
