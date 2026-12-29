import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace IntegerRequirement {
  /** How a whole number can be compared. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.IntegerLessThanOrEqual
    | ApplicationRoleConnectionMetadataType.IntegerGreaterThanOrEqual
    | ApplicationRoleConnectionMetadataType.IntegerEqual
    | ApplicationRoleConnectionMetadataType.IntegerNotEqual;
}

/** Asks for a whole number, which is at least what is picked unless `type` says otherwise. */
export class IntegerRequirement extends BaseRequirement<IntegerRequirement.Type, number> {
  readonly type =
    this['~data'].type ?? ApplicationRoleConnectionMetadataType.IntegerGreaterThanOrEqual;
}
