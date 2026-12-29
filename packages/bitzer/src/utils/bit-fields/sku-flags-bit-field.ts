import type { SKUFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

export class SkuFlagsBitField extends BitField<SKUFlags> {}
