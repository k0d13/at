import type { RoleFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Role flags. */
export class RoleFlagsBitField extends BitField<RoleFlags> {}
