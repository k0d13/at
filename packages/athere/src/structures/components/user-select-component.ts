import type { APIUserSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

/** A select menu of users. */
export class UserSelectComponent extends AutoSelectComponent<APIUserSelectComponent> {}
