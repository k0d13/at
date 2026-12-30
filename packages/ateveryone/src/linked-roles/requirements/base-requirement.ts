import type { Payload } from 'atsomeone';
import type {
  APIApplicationRoleConnectionMetadata,
  ApplicationRoleConnectionMetadataType,
} from 'discord-api-types/v10';

export namespace BaseRequirement {
  /** Configuration for a linked role requirement. */
  export type Data<Kind extends ApplicationRoleConnectionMetadataType> = Payload.Body<
    Omit<APIApplicationRoleConnectionMetadata, 'type' | 'key'>
  > & {
    /** Comparison between the user's value and the server's threshold. */
    type?: Kind;
  };

  /** User value for a linked role requirement. */
  export type Value<Self> = Self extends BaseRequirement<any, infer Value> ? Value : never;
}

/** Condition that server admins can apply to a linked role. */
export abstract class BaseRequirement<
  Kind extends ApplicationRoleConnectionMetadataType = ApplicationRoleConnectionMetadataType,
  Value extends number | boolean | Date = number | boolean | Date,
> {
  // Carries the value type without adding a runtime field
  declare readonly '~value': Value;

  abstract readonly type: Kind;
  readonly '~data': BaseRequirement.Data<Kind>;

  constructor(data: BaseRequirement.Data<Kind>) {
    this['~data'] = data;
  }

  '~write'(key: string): Payload.Body<APIApplicationRoleConnectionMetadata> {
    return { ...this['~data'], type: this.type, key };
  }
}
