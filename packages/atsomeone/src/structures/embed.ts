import { type APIEmbed, EmbedType } from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { EmbedFlagsBitField } from '#/utils/bit-fields/embed-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { ContainerComponent } from './components/container-component.js';

/** An embed attached to a message. */
export class Embed {
  readonly client: Client;
  readonly '~data': APIEmbed;

  constructor(client: Client, data: APIEmbed) {
    this.client = client;
    this['~data'] = data;
  }

  /** Original Discord embed payload, suitable for reuse in a message. */
  toJSON() {
    return this['~data'];
  }

  /** Embed type. Bot-created embeds use `rich`. Link previews depend on the linked content. */
  get type() {
    return this['~data'].type ?? EmbedType.Rich;
  }
  get flags() {
    return new EmbedFlagsBitField(this['~data'].flags);
  }
  get title() {
    return this['~data'].title;
  }
  get description() {
    return this['~data'].description;
  }
  get url() {
    return this['~data'].url;
  }
  get color() {
    return this['~data'].color;
  }

  get hexColor() {
    if (this.color === undefined) return undefined;
    return `#${this.color.toString(16).padStart(6, '0')}`;
  }

  get timestamp() {
    const { timestamp } = this['~data'];
    return timestamp ? new Date(timestamp) : undefined;
  }

  get fields() {
    return (this['~data'].fields ?? []).map(({ name, value, inline }) => ({
      name,
      value,
      inline: inline ?? false,
    }));
  }

  get author() {
    return Payload.read(this['~data'].author);
  }
  get footer() {
    return Payload.read(this['~data'].footer);
  }
  get provider() {
    return Payload.read(this['~data'].provider);
  }
  get image() {
    return Payload.read(this['~data'].image);
  }
  get thumbnail() {
    return Payload.read(this['~data'].thumbnail);
  }
  get video() {
    return Payload.read(this['~data'].video);
  }
  get audio() {
    return Payload.read(this['~data'].audio);
  }

  get components() {
    return (this['~data'].components ?? []).map(
      (data) => new ContainerComponent(this.client, data),
    );
  }
}
