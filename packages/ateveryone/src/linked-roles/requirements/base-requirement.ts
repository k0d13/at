import type { Payload } from 'atsomeone';
import type {
  APIApplicationRoleConnectionMetadata,
  ApplicationRoleConnectionMetadataType,
} from 'discord-api-types/v10';

export namespace BaseRequirement {
  /** What a requirement is made with. */
  export type Data<Kind extends ApplicationRoleConnectionMetadataType> = Payload.Body<
    Omit<APIApplicationRoleConnectionMetadata, 'type' | 'key'>
  > & {
    /** How what a user has is compared with what a server's admins pick */
    type?: Kind;
  };

  /** What a user has for a requirement. */
  export type Value<Self> = Self extends BaseRequirement<any, infer Value> ? Value : never;
}

/** Something that a server's admins can ask of people for a linked role. */
export abstract class BaseRequirement<
  Kind extends ApplicationRoleConnectionMetadataType = ApplicationRoleConnectionMetadataType,
  Value extends number | boolean | Date = number | boolean | Date,
> {
  // Only a type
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
