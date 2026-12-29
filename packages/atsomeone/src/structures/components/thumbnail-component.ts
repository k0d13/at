import type { APIThumbnailComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseComponent } from './base-component.js';

/** A small image, such as beside the text of a section. */
export class ThumbnailComponent extends BaseComponent<APIThumbnailComponent> {
  get media() {
    return Payload.read(this['~data'].media);
  }
  get description() {
    return this['~data'].description ?? undefined;
  }
  get spoiler() {
    return this['~data'].spoiler ?? false;
  }

  /** How big it is shown, as a `ThumbnailSize`, not a number of bytes. */
  get size() {
    return this['~data'].size;
  }
}
