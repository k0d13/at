import type { RoleFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** The flags of a role. */
export class RoleFlagsBitField extends BitField<RoleFlags> {}
