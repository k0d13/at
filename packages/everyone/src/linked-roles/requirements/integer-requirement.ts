import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace IntegerRequirement {
  /** Supported integer comparisons. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.IntegerLessThanOrEqual
    | ApplicationRoleConnectionMetadataType.IntegerGreaterThanOrEqual
    | ApplicationRoleConnectionMetadataType.IntegerEqual
    | ApplicationRoleConnectionMetadataType.IntegerNotEqual;
}

/**
 * Requires an integer at or above the server's threshold unless `type` specifies another
 * comparison.
 */
export class IntegerRequirement extends BaseRequirement<IntegerRequirement.Type, number> {
  readonly type =
    this[' data'].type ?? ApplicationRoleConnectionMetadataType.IntegerGreaterThanOrEqual;
}
