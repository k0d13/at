import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace DateRequirement {
  /** Supported date comparisons. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.DatetimeLessThanOrEqual
    | ApplicationRoleConnectionMetadataType.DatetimeGreaterThanOrEqual;
}

/**
 * Requires a date at least the configured number of days in the past. `DatetimeGreaterThanOrEqual`
 * sets a maximum age instead.
 */
export class DateRequirement extends BaseRequirement<DateRequirement.Type, Date> {
  readonly type =
    this[' data'].type ?? ApplicationRoleConnectionMetadataType.DatetimeLessThanOrEqual;
}
