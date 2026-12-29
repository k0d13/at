import type { GuildMemberFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** The flags of a guild member. */
export class GuildMemberFlagsBitField extends BitField<GuildMemberFlags> {}
