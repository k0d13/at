import { type BitField, PermissionsBitField, type RepliableInteraction } from 'bitzer';
import { Middleware } from './middleware.js';

// What the bot has to be allowed to do in the channel
export abstract class BotPermissions extends Middleware {
  abstract readonly permissions: BitField.Resolvable<bigint>;
  missing = new PermissionsBitField();

  run(interaction: RepliableInteraction, next: Middleware.Next) {
    const { appPermissions } = interaction;
    if (appPermissions.has(this.permissions)) return next();

    this.missing = appPermissions.missing(this.permissions);
    return this.denied(interaction);
  }

  // What to do without them, such as reply with what is missing
  abstract denied(interaction: RepliableInteraction): unknown;
}
