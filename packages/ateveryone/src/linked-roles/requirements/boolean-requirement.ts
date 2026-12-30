import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace BooleanRequirement {
  /** Supported boolean comparisons. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.BooleanEqual
    | ApplicationRoleConnectionMetadataType.BooleanNotEqual;
}

/** Requires `true` by default. Set `type` to `BooleanNotEqual` to require `false`. */
export class BooleanRequirement extends BaseRequirement<BooleanRequirement.Type, boolean> {
  readonly type = this['~data'].type ?? ApplicationRoleConnectionMetadataType.BooleanEqual;
}
