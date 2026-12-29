import { type BitField, PermissionsBitField } from 'atsomeone';
import type {
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
  RESTPostAPIApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import type { BaseAction } from '#/actions/base-action.js';
import type { Middleware } from '#/middlewares/middleware.js';

export namespace BaseCommand {
  /** What an interaction is known to have after the middlewares of a command. */
  export type Proof<Self extends BaseCommand> = Middleware.Proof<Self['middlewares'][number]>;
}

/**
 * What every kind of command and command group has.
 *
 * One is made for the whole app, so nothing about a single run should be kept on it.
 */
export abstract class BaseCommand {
  abstract readonly type: ApplicationCommandType;
  abstract readonly name: string;

  /**
   * Permissions needed to see the command, until a server's admins change that.
   *
   * For a rule they cannot change, use a middleware. Discord takes this, `contexts`,
   * `integrationTypes` and `nsfw` for a whole command, so they do nothing on one in a group.
   */
  readonly defaultMemberPermissions: BitField.Resolvable<bigint> | undefined;

  /** Where it can be used. Discord only takes this for global commands. */
  readonly contexts: readonly InteractionContextType[] | undefined;

  /**
   * Which installs of the app have it: to servers, to users or both. Only for global commands.
   */
  readonly integrationTypes: readonly ApplicationIntegrationType[] | undefined;

  /** Whether it is age restricted. */
  readonly nsfw: boolean | undefined;

  /** Run around `run`, in order, after those of the app and of any groups. */
  readonly middlewares: readonly Middleware.Type[] = [];

  /** The buttons, menus and modals this sends, so that they are answered. */
  readonly actions: readonly BaseAction.Type[] = [];

  // Discord only takes these for a whole command, so they do nothing on one in a group
  get '~settings'() {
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

  /** Get what Discord is sent to register it. */
  abstract toJSON(): RESTPostAPIApplicationCommandsJSONBody;
}
