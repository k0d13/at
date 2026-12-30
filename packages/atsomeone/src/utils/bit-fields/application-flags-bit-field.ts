import type { ApplicationFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Application flags. */
export class ApplicationFlagsBitField extends BitField<ApplicationFlags> {}
