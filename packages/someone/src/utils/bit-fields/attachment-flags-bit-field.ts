import type { AttachmentFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

/** Attachment flags. */
export class AttachmentFlagsBitField extends BitField<AttachmentFlags> {}
