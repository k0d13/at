import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace BooleanRequirement {
  /** How true or false can be compared. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.BooleanEqual
    | ApplicationRoleConnectionMetadataType.BooleanNotEqual;
}

/** Asks for something to be true, or false with `BooleanNotEqual` as its `type`. */
export class BooleanRequirement extends BaseRequirement<BooleanRequirement.Type, boolean> {
  readonly type = this['~data'].type ?? ApplicationRoleConnectionMetadataType.BooleanEqual;
}
