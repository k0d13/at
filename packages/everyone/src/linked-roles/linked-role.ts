import { Payload } from 'atsomeone';
import type { APIApplicationRoleConnectionMetadata } from 'discord-api-types/v10';
import type { BaseRequirement } from './requirements/base-requirement.js';

export namespace LinkedRole {
  /** Class accepted by the app's `linkedRole` option. */
  export type Type = new () => LinkedRole;

  /** User access to update, such as an `Authorization` from `@atsomeone/http/oauth2`. */
  export interface Authorization {
    setRoleConnection(connection: {
      platformName?: string;
      platformUsername?: string | undefined;
      metadata?: Record<string, number | boolean | Date | undefined>;
    }): Promise<unknown>;
  }

  /** User values keyed by `requirements`. Use `undefined` for missing values. */
  export type Values<Self extends LinkedRole> = {
    [Key in keyof Self['requirements']]:
      | BaseRequirement.Value<Self['requirements'][Key]>
      | undefined;
  };
}

/**
 * Defines up to five requirements for the app's linked role. Users link accounts through the
 * `OAuth2` plugin from `@atsomeone/http`. Discord evaluates the values against each server's
 * thresholds.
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
  /** Service name displayed on linked user profiles. */
  abstract readonly platform: string;

  /**
   * Requirements registered with Discord using snake_case keys. Renaming a key invalidates existing
   * user values until the app submits them again.
   */
  abstract readonly requirements: Record<string, BaseRequirement>;

  /** Returns the linked role metadata for Discord registration. */
  toJSON(): APIApplicationRoleConnectionMetadata[] {
    return Object.entries(this.requirements).map(([key, requirement]) =>
      Payload.write<APIApplicationRoleConnectionMetadata>(requirement[' write'](this.#key(key))),
    );
  }

  // Discord requires lowercase metadata keys
  #key(key: string) {
    return key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
  }

  /**
   * Updates the user's role connection so Discord can evaluate their eligibility.
   *
   * @param authorization User authorisation with the `role_connections.write` scope.
   * @param username User's name on the linked service.
   */
  static async set<Self extends LinkedRole>(
    this: new () => Self,
    authorization: LinkedRole.Authorization,
    values: LinkedRole.Values<Self>,
    username?: string,
  ) {
    const role = new this();
    const metadata = Object.entries<number | boolean | Date | undefined>(values);
    await authorization.setRoleConnection({
      platformName: role.platform,
      platformUsername: username,
      metadata: Object.fromEntries(metadata.map(([key, value]) => [role.#key(key), value])),
    });
  }
}
