import type { SKUFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** The flags of a product, which Discord calls a SKU. */
export class ProductFlagsBitField extends BitField<SKUFlags> {}
