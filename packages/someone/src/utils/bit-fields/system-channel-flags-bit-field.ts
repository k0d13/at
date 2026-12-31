import type { GuildSystemChannelFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** System channel flags. Each one turns off a kind of message. */
export class SystemChannelFlagsBitField extends BitField<GuildSystemChannelFlags> {}
