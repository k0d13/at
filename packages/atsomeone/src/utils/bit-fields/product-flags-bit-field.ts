import type { SKUFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Product flags for a Discord SKU. */
export class ProductFlagsBitField extends BitField<SKUFlags> {}
