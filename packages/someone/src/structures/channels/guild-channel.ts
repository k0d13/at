import type { ChannelType } from 'discord-api-types/v10';
import { PermissionOverwriteManager } from '#/managers/permission-overwrite-manager.js';
import { BaseChannel } from './base-channel.js';

/** Guild channels other than threads. Threads inherit permissions from their parent channel. */
export abstract class GuildChannel<
  Type extends ChannelType | undefined = ChannelType,
> extends BaseChannel<Type> {
  get position() {
    return this[' data'].position;
  }

  get permissionOverwrites(): PermissionOverwriteManager {
    return this[' keep']('permissionOverwrites', new PermissionOverwriteManager(this));
  }
}
