import type { ChannelType } from 'discord-api-types/v10';
import { GuildChannel } from './guild-channel.js';

export class GuildCategoryChannel extends GuildChannel<ChannelType.GuildCategory> {}
