import type { APIMentionableSelectComponent } from 'discord-api-types/v10';
import { AutoSelectComponent } from './auto-select-component.js';

/** A user and role selection menu. */
export class MentionableSelectComponent extends AutoSelectComponent<APIMentionableSelectComponent> {}
