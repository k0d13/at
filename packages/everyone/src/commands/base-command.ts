import { type BitField, PermissionsBitField } from 'atsomeone';
import type {
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
  RESTPostAPIApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import type { BaseAction } from '#/actions/base-action.js';
import type { GuildOnly } from '#/middlewares/guild-only.js';
import type { Middleware } from '#/middlewares/middleware.js';

export namespace BaseCommand {
  /** Interaction properties guaranteed by the command's middleware and `contexts`. */
  export type Proof<Self extends BaseCommand> = Middleware.Proof<Self['middlewares'][number]> &
    (Self['contexts'] extends readonly [InteractionContextType.Guild] ? GuildOnly.Proof : unknown);
}

/**
 * Shared configuration for commands and command groups. The app reuses instances, so keep
 * invocation data local to `run`.
 */
export abstract class BaseCommand {
  abstract readonly type: ApplicationCommandType;
  abstract readonly name: string;

  /**
   * Default permissions for command visibility. Server admins can override them. Use middleware for
   * runtime enforcement.
   *
   * Set this field, `contexts`, `integrationTypes` and `nsfw` on the top-level command or group.
   */
  readonly defaultMemberPermissions: BitField.Resolvable<bigint> | undefined;

  /**
   * Contexts where this global command is available. Declare `[InteractionContextType.Guild] as
   * const` for `run` to always have a guild and member. A subcommand can repeat its group's contexts
   * for the same types.
   */
  readonly contexts: readonly InteractionContextType[] | undefined;

  /** Installation types supported by this global command, including user and server installs. */
  readonly integrationTypes: readonly ApplicationIntegrationType[] | undefined;

  /** Whether Discord restricts this command by age. */
  readonly nsfw: boolean | undefined;

  /** Middleware for this command, in order after app and group middleware. */
  readonly middlewares: readonly Middleware.Type[] = [];

  /** Action classes for the buttons, menus, views and modals this command sends. */
  readonly actions: readonly BaseAction.Type[] = [];

  get ' settings'() {
    const { defaultMemberPermissions: permissions, contexts, integrationTypes, nsfw } = this;
    const isRestricted = permissions !== undefined;

    return {
      default_member_permissions: isRestricted
        ? new PermissionsBitField(permissions).toJSON()
        : undefined,
      contexts: contexts && [...contexts],
      integration_types: integrationTypes && [...integrationTypes],
      nsfw,
    };
  }

  /** Returns the command definition for Discord registration. */
  abstract toJSON(): RESTPostAPIApplicationCommandsJSONBody;
}
