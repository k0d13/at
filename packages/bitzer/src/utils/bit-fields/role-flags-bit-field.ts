import type { RoleFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

export class RoleFlagsBitField extends BitField<RoleFlags> {}
