import type { APIMediaGalleryComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseComponent } from './base-component.js';

/** A gallery of images and other media. */
export class MediaGalleryComponent extends BaseComponent<APIMediaGalleryComponent> {
  get items() {
    return this[' data'].items.map(({ media, description, spoiler }) => ({
      media: Payload.read(media),
      description: description ?? undefined,
      spoiler: spoiler ?? false,
    }));
  }
}
