import type { APIFileComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { BaseComponent } from './base-component.js';

/** File attachment displayed in a message. */
export class FileComponent extends BaseComponent<APIFileComponent> {
  get file() {
    return Payload.read(this['~data'].file);
  }
  get name() {
    return this['~data'].name;
  }

  /** File size in bytes. */
  get size() {
    return this['~data'].size;
  }
  get spoiler() {
    return this['~data'].spoiler ?? false;
  }
}
