import type { APIFileComponent } from 'discord-api-types/v10';
import { Payload } from '#/utils/payload.js';
import { Component } from './component.js';

export class FileComponent extends Component<APIFileComponent> {
  get file() {
    return Payload.read(this['~data'].file);
  }
  get name() {
    return this['~data'].name;
  }

  // In bytes
  get size() {
    return this['~data'].size;
  }
  get spoiler() {
    return this['~data'].spoiler ?? false;
  }
}
