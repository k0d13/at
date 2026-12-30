import type { GuildMemberFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Guild member flags. */
export class GuildMemberFlagsBitField extends BitField<GuildMemberFlags> {}
