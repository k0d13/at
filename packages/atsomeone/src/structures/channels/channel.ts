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

/** Union of channel classes. Check `type` to narrow the channel. */
export type Channel = Channel.Types[keyof Channel.Types];

export namespace Channel {
  /** Raw Discord channel data. Available fields depend on the channel type. */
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

  /** Minimum channel data, consisting of its ID. */
  export type PartialData = Pick<Data, 'id'> & Partial<Data>;

  /** Channel or channel ID. */
  export type Resolvable = Snowflake | BaseChannel;

  /** Editable channel properties. */
  export type EditOptions = Payload.Write<RESTPatchAPIChannelJSONBody>;

  /** Maps each channel type to its class. */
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

  /** Class for the specified channel type, or the full channel union when unknown. */
  export type Of<Type> = Type extends keyof Types ? Types[Type] : Channel;

  /** A channel that supports messages. */
  export type Text = Extract<Channel, TextChannel>;

  /** Guild channels other than threads. Threads inherit permissions from their parent channel. */
  export type Guild = Extract<Channel, GuildChannel>;

  /** Channel that supports a voice connection. */
  export type Voice = Extract<Channel, GuildVoicedChannel>;

  /** A channel that supports threads. */
  export type Threaded = Extract<Channel, GuildThreadedChannel>;
}
