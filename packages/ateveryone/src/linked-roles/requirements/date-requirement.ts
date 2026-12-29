import { ApplicationRoleConnectionMetadataType } from 'discord-api-types/v10';
import { BaseRequirement } from './base-requirement.js';

export namespace DateRequirement {
  /** How a date can be compared. */
  export type Type =
    | ApplicationRoleConnectionMetadataType.DatetimeLessThanOrEqual
    | ApplicationRoleConnectionMetadataType.DatetimeGreaterThanOrEqual;
}

/**
 * Asks for a date, which is at least as many days ago as is picked.
 *
 * With `DatetimeGreaterThanOrEqual` as its `type`, it is at most that many.
 */
export class DateRequirement extends BaseRequirement<DateRequirement.Type, Date> {
  readonly type =
    this['~data'].type ?? ApplicationRoleConnectionMetadataType.DatetimeLessThanOrEqual;
}
