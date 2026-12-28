import { type BitField, PermissionsBitField, type RepliableInteraction } from 'bitzer';
import { Precondition } from './precondition.js';

// What the bot has to be allowed to do in the channel
export abstract class BotPermissions extends Precondition {
  abstract readonly permissions: BitField.Resolvable<bigint>;
  missing = new PermissionsBitField();

  check({ appPermissions }: RepliableInteraction) {
    this.missing = appPermissions.missing(this.permissions);
    return appPermissions.has(this.permissions);
  }

  static with(...permissions: BitField.Resolvable<bigint>[]): new () => BotPermissions {
    return class extends BotPermissions {
      permissions = permissions;
    };
  }
}
