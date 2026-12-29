import type {
  APIGuildForumTag,
  APIOverwrite,
  APIThreadMetadata,
  APIUser,
  ChannelType,
  RESTPatchAPIChannelJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Payload } from '#/utils/payload.js';
import type { BaseChannel } from './base-channel.js';
import type { DMChannel } from './dm-channel.js';
import type { GroupDMChannel } from './group-dm-channel.js';
import type { GuildAnnouncementChannel } from './guild-announcement-channel.js';
import type { GuildCategoryChannel } from './guild-category-channel.js';
import type { GuildChannel } from './guild-channel.js';
import type { GuildForumChannel } from './guild-forum-channel.js';
import type { GuildMediaChannel } from './guild-media-channel.js';
import type { GuildStageChannel } from './guild-stage-channel.js';
import type { GuildTextChannel } from './guild-text-channel.js';
import type { GuildThreadedChannel } from './guild-threaded-channel.js';
import type { GuildVoiceChannel } from './guild-voice-channel.js';
import type { GuildVoicedChannel } from './guild-voiced-channel.js';
import type { TextChannel } from './text-channel.js';
import type { ThreadChannel } from './thread-channel.js';

// Any kind there is, which checking the type narrows down
export type Channel = Channel.Types[keyof Channel.Types];

export namespace Channel {
  // Every kind of channel in one, as Discord does: which fields are there depends on the type
  export interface Data {
    id: Snowflake;
    type: ChannelType;
    name?: string | null;
    topic?: string | null;
    position?: number;
    nsfw?: boolean;
    rate_limit_per_user?: number;
    permission_overwrites?: APIOverwrite[];
    thread_metadata?: APIThreadMetadata;
    owner_id?: Snowflake;
    last_message_id?: Snowflake | null;
    parent_id?: Snowflake | null;
    guild_id?: Snowflake;
    last_pin_timestamp?: string | null;
    status?: string | null;
    voice_start_time?: number | null;
    bitrate?: number;
    user_limit?: number;
    available_tags?: APIGuildForumTag[];
    applied_tags?: Snowflake[];
    recipients?: APIUser[];
  }
  export type PartialData = Pick<Data, 'id'> & Partial<Data>;
  export type Resolvable = Snowflake | BaseChannel;
  export type EditOptions = Payload.Write<RESTPatchAPIChannelJSONBody>;

  export interface Types {
    [ChannelType.GuildText]: GuildTextChannel;
    [ChannelType.DM]: DMChannel;
    [ChannelType.GuildVoice]: GuildVoiceChannel;
    [ChannelType.GroupDM]: GroupDMChannel;
    [ChannelType.GuildCategory]: GuildCategoryChannel;
    [ChannelType.GuildAnnouncement]: GuildAnnouncementChannel;
    [ChannelType.AnnouncementThread]: ThreadChannel;
    [ChannelType.PublicThread]: ThreadChannel;
    [ChannelType.PrivateThread]: ThreadChannel;
    [ChannelType.GuildStageVoice]: GuildStageChannel;
    [ChannelType.GuildForum]: GuildForumChannel;
    [ChannelType.GuildMedia]: GuildMediaChannel;
  }

  // The class for a type, or any if it is not known
  export type Of<Type> = Type extends keyof Types ? Types[Type] : Channel;

  export type Text = Extract<Channel, TextChannel>;
  // Not threads
  export type Guild = Extract<Channel, GuildChannel>;
  export type Voice = Extract<Channel, GuildVoicedChannel>;
  export type Threaded = Extract<Channel, GuildThreadedChannel>;
}
