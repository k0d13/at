import type { ChannelType } from 'discord-api-types/v10';
import { GuildChannel } from './guild-channel.js';

/** A category, which other channels can be in. */
export class GuildCategoryChannel extends GuildChannel<ChannelType.GuildCategory> {}
