import type { APIThumbnailComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseComponent } from './base-component.js';

/** A small image displayed alongside content, such as a section's text. */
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

  /** Display size as a `ThumbnailSize` value, independent of file size. */
  get size() {
    return this['~data'].size;
  }
}
