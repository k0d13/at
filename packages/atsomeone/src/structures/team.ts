import type { BaseImageURLOptions } from '@discordjs/rest';
import type { APITeam } from 'discord-api-types/v10';
import { BaseSnowflake } from './base-snowflake.js';

/** A team of developers that owns an application. */
export class Team extends BaseSnowflake<APITeam> {
  override toString() {
    return this.name;
  }

  get name() {
    return this['~data'].name;
  }
  get icon() {
    return this['~data'].icon ?? undefined;
  }

  /** Returns the team icon URL, if available. */
  iconUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.teamIcon(this.id, hash, options) : undefined;
  }

  get ownerId() {
    return this['~data'].owner_user_id;
  }

  /** Team members with their role and whether they have accepted the invitation. */
  get members() {
    return this['~data'].members.map(({ user, role, membership_state: membershipState }) => ({
      user: this.client.users['~get'](user),
      role,
      membershipState,
    }));
  }
}
