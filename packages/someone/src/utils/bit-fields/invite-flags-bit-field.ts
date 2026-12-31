import type { InviteFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Invite flags. */
export class InviteFlagsBitField extends BitField<InviteFlags> {}
