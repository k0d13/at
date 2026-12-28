import { type BitField, PermissionsBitField } from 'bitzer';
import type {
  ApplicationCommandType,
  ApplicationIntegrationType,
  InteractionContextType,
  RESTPostAPIApplicationCommandsJSONBody,
} from 'discord-api-types/v10';
import type { Action } from '#/actions/action.js';
import type { Precondition } from '#/preconditions/precondition.js';

export namespace BaseCommand {
  export type Proof<C extends BaseCommand> = Precondition.Proof<C['preconditions'][number]>;
}

// One is made for the whole app, so nothing about a single run should be kept on it
export abstract class BaseCommand {
  abstract readonly type: ApplicationCommandType;
  abstract readonly name: string;
  // Who sees it, until a server's admins change that. For a rule they cannot change, use a precondition
  readonly defaultMemberPermissions: BitField.Resolvable<bigint> | undefined;
  // Where it can be used, and whether by servers or users that add the app
  readonly contexts: readonly InteractionContextType[] | undefined;
  readonly integrationTypes: readonly ApplicationIntegrationType[] | undefined;
  readonly nsfw: boolean | undefined;
  readonly preconditions: readonly Precondition.Type[] = [];
  // The buttons, menus and modals this sends, so that they are answered
  readonly actions: readonly Action.Type[] = [];

  // Discord only takes these for a whole command, so they do nothing on one in a group
  protected get '~settings'() {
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

  // For Discord to register it
  abstract toJSON(): RESTPostAPIApplicationCommandsJSONBody;
}
