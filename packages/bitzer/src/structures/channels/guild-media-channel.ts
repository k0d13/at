import type { ChannelType } from 'discord-api-types/v10';
import { GuildForumChannel } from './guild-forum-channel.js';

export class GuildMediaChannel extends GuildForumChannel<ChannelType.GuildMedia> {}
