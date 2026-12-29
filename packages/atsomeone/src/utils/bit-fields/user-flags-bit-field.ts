import type { UserFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** The flags of a user. */
export class UserFlagsBitField extends BitField<UserFlags> {}
