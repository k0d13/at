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

/** Any kind of channel there is, which checking the type narrows down. */
export type Channel = Channel.Types[keyof Channel.Types];

export namespace Channel {
  /** Every kind of channel in one, as Discord does: which fields are there depends on the type. */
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

  /** The least that is known of a channel: its id. */
  export type PartialData = Pick<Data, 'id'> & Partial<Data>;

  /** A channel, or its id. */
  export type Resolvable = Snowflake | BaseChannel;

  /** What to change on a channel. */
  export type EditOptions = Payload.Write<RESTPatchAPIChannelJSONBody>;

  /** The class for each channel type. */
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

  /** The class for a type, or any channel if it is not known. */
  export type Of<Type> = Type extends keyof Types ? Types[Type] : Channel;

  /** Any channel with messages. */
  export type Text = Extract<Channel, TextChannel>;

  /** Any channel in a guild but threads. */
  export type Guild = Extract<Channel, GuildChannel>;

  /** Any channel that can be joined. */
  export type Voice = Extract<Channel, GuildVoicedChannel>;

  /** Any channel that can have threads in it. */
  export type Threaded = Extract<Channel, GuildThreadedChannel>;
}
