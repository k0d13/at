import type { APIMentionableSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

/** A select menu of users and roles. */
export class MentionableSelectComponent extends AutoSelectComponent<APIMentionableSelectComponent> {}
