import type { EmbedFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Embed flags. */
export class EmbedFlagsBitField extends BitField<EmbedFlags> {}
