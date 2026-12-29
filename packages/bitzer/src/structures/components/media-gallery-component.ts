import type { APIMediaGalleryComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Component } from './component.js';

export class MediaGalleryComponent extends Component<APIMediaGalleryComponent> {
  get items() {
    return this['~data'].items.map(({ media, description, spoiler }) => ({
      media: Payload.read(media),
      description: description ?? undefined,
      spoiler: spoiler ?? false,
    }));
  }
}
