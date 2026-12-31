import type { ApplicationFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Application flags. Accepts bigints for flags that `ApplicationFlags` does not list yet. */
export class ApplicationFlagsBitField extends BitField<ApplicationFlags | bigint> {}
