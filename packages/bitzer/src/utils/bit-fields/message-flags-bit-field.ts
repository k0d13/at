import type { MessageFlags } from 'discord-api-types/v10';
import { BitField } from './bit-field.js';

export class MessageFlagsBitField extends BitField<MessageFlags> {}
