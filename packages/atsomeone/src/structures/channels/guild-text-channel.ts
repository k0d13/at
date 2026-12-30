import type { ChannelType } from 'discord-api-types/v10';
import { Mixin } from '#/utils/mixin.js';
import { GuildThreadedChannel } from './guild-threaded-channel.js';
import { TextChannel } from './text-channel.js';

/** A text channel in a guild. */
export class GuildTextChannel<
  Type extends ChannelType.GuildText | ChannelType.GuildAnnouncement = ChannelType.GuildText,
> extends Mixin(GuildThreadedChannel, TextChannel)<Type> {}
