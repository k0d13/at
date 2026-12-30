import type { ChannelType } from 'discord-api-types/v10';
import { GuildChannel } from './guild-channel.js';

/** Category that groups other guild channels. */
export class GuildCategoryChannel extends GuildChannel<ChannelType.GuildCategory> {}
