import type { APIThumbnailComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseComponent } from './base-component.js';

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
  get size() {
    return this['~data'].size;
  }
}
