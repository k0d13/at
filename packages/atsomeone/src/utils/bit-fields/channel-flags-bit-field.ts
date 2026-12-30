import type { ChannelFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Channel flags. */
export class ChannelFlagsBitField extends BitField<ChannelFlags> {}
