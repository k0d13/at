import type { SKUFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Flags for a Discord SKU. */
export class SKUFlagsBitField extends BitField<SKUFlags> {}
