import type { ThreadMemberFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Thread member flags. */
export class ThreadMemberFlagsBitField extends BitField<ThreadMemberFlags> {}
