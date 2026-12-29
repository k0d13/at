import { type Authorization, Payload } from 'atsomeone';
import type { APIApplicationRoleConnectionMetadata } from 'discord-api-types/v10';
import type { BaseRequirement } from './requirements/base-requirement.js';

export namespace LinkedRole {
  /** What `linkedRole` of an app takes: a linked role class. */
  export type Type = new () => LinkedRole;

  /** What a user has for each requirement, keyed like `requirements`. `undefined` for nothing. */
  export type Values<Self extends LinkedRole> = {
    [Key in keyof Self['requirements']]:
      | BaseRequirement.Value<Self['requirements'][Key]>
      | undefined;
  };
}

/**
 * What servers can ask of people before they get a role, checked by Discord.
 *
 * An app can have one, with up to 5 requirements. People log in for it with the `OAuth2` plugin of
 * `@atsomeone/http`.
 *
 * @example
 * ```ts
 * class Baker extends LinkedRole {
 *   platform = 'Biscuit Club';
 *   requirements = {
 *     cookies: new IntegerRequirement({ name: 'Cookies', description: 'Cookies baked' }),
 *   };
 * }
 *
 * await Baker.set(authorization, { cookies: 12 }, user.username);
 * ```
 */
export abstract class LinkedRole {
  /** What you are called, shown on the profile of anyone who links. */
  abstract readonly platform: string;

  /**
   * What can be asked for. Discord is given each key in snake case.
   *
   * Renaming a key loses what everyone has for it, until it is set again.
   */
  abstract readonly requirements: Record<string, BaseRequirement>;

  /** Get what Discord is sent to register it. */
  toJSON(): APIApplicationRoleConnectionMetadata[] {
    return Object.entries(this.requirements).map(([key, requirement]) =>
      Payload.write<APIApplicationRoleConnectionMetadata>(requirement['~write'](this.#key(key))),
    );
  }

  // Discord takes no capitals in these
  #key(key: string) {
    return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }

  /**
   * Say what a user has, which decides the roles they can have.
   *
   * @param authorization From the user, with the `role_connections.write` scope
   * @param username What the user is called on your platform
   */
  static async set<Self extends LinkedRole>(
    this: new () => Self,
    authorization: Authorization,
    values: LinkedRole.Values<Self>,
    username?: string,
  ) {
    const role = new this();
    const metadata = Object.entries<Authorization.RoleConnectionValue | undefined>(values);
    await authorization.setRoleConnection({
      platformName: role.platform,
      platformUsername: username,
      metadata: Object.fromEntries(metadata.map(([key, value]) => [role.#key(key), value])),
    });
  }
}
