import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { StartForumThreadOptions } from '@discordjs/core/http-only';
import type {
  APIThreadList,
  ChannelType,
  RESTPostAPIChannelThreadsJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import type { Client } from '#/client/client.js';
import { WrongChannelError } from '#/errors/wrong-channel-error.js';
import type { Channel } from '#/structures/channels/channel.js';
import type { GuildThreadedChannel } from '#/structures/channels/guild-threaded-channel.js';
import type { ThreadChannel } from '#/structures/channels/thread-channel.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Message } from '#/structures/message.js';
import { ThreadMember } from '#/structures/thread-member.js';
import { Payload } from '#/utils/payload.js';
import { BaseManager } from './base-manager.js';

export namespace ThreadManager {
  /** Options for creating a standalone thread. */
  export type ThreadOptions = Payload.Write<RESTPostAPIChannelThreadsJSONBody>;

  /** Forum post configuration, including the thread and its initial message. */
  export type PostOptions = Payload.Body<Omit<StartForumThreadOptions, 'message'>> & {
    message: Message.With<StartForumThreadOptions['message']>;
  };

  /** Creation options for the channel type. Forum and media channels only accept posts. */
  export type CreateOptions<Type extends ChannelType = ChannelType> = Type extends
    | ChannelType.GuildForum
    | ChannelType.GuildMedia
    ? PostOptions
    : ThreadOptions;

  /** Threads and the bot's memberships, both keyed by thread ID. */
  export interface List {
    threads: Collection<Snowflake, ThreadChannel>;
    members: Collection<Snowflake, ThreadMember>;
  }

  /** Filters and pagination for archived threads. */
  export interface ArchivedOptions {
    /** Fetch private threads instead of public threads. */
    private?: boolean;
    /** Only threads archived before this date. */
    before?: Date;
    /** Maximum number of threads to return, up to 100. */
    limit?: number;
  }

  /** Pagination for archived private threads the bot has joined. */
  export interface JoinedArchivedOptions {
    /** Only threads with IDs before this ID. */
    before?: Snowflake;
    /** Maximum number of threads to return, up to 100. */
    limit?: number;
  }
}

/** Manages the channel's threads, including forum and media posts. */
export class ThreadManager<Type extends ChannelType = ChannelType> extends BaseManager {
  readonly #channel: GuildThreadedChannel<any>;

  constructor(channel: GuildThreadedChannel<Type>) {
    super(channel.client);
    this.#channel = channel;
  }

  /** Cached threads in this channel. Threads count towards the `channels` cache limit. */
  get cache() {
    const { id, guildId } = this.#channel;
    const siblings = this.client.channels[' cache'].in(guildId ?? '') as ReadonlyCollection<
      Snowflake,
      ThreadChannel
    >;
    return siblings.filter(({ parentId }) => parentId === id);
  }

  /**
   * Returns a cached thread or fetches it from Discord.
   *
   * @throws If the thread belongs to another channel.
   */
  async fetch(resolvable: Channel.Resolvable, options?: BaseManager.FetchOptions) {
    const thread = (await this.client.channels.fetch(resolvable, options)) as ThreadChannel;
    if (thread.parentId !== this.#channel.id)
      throw new WrongChannelError({
        threadId: thread.id,
        expected: this.#channel.id,
        actual: thread.parentId,
      });
    return thread;
  }

  // Discord returns the bot's memberships separately from the threads in list responses
  static ' list'(client: Client, data: APIThreadList, guildId?: Snowflake): ThreadManager.List {
    const threads = new Collection<Snowflake, ThreadChannel>();
    const members = new Collection<Snowflake, ThreadMember>();
    for (const item of data.threads) {
      const channel = item as Channel.Data;
      const thread = client.channels[' cache'].add({
        ...channel,
        guild_id: guildId ?? channel.guild_id,
      }) as ThreadChannel;
      threads.set(thread.id, thread);
    }
    for (const member of data.members) {
      const thread = member.id && threads.get(member.id);
      if (!thread) continue;
      const user_id = member.user_id ?? client.user.id;
      members.set(thread.id, new ThreadMember(client, { ...member, user_id }, thread));
    }
    return { threads, members };
  }

  /** Fetches the channel's active threads and the bot's memberships. */
  async fetchActive() {
    // Discord only lists active threads for a whole guild
    const guild: PartialGuild | undefined =
      this.#channel.guild ?? (await this.#channel.fetch()).guild;
    const active = await guild!.channels.fetchActiveThreads();
    const threads = active.threads.filter(({ parentId }) => parentId === this.#channel.id);
    const members = active.members.filter((_, id) => threads.has(id));
    return { threads, members };
  }

  /** Fetches up to 100 archived threads keyed by ID, most recently archived first. */
  async fetchArchived({ private: isPrivate, before, limit }: ThreadManager.ArchivedOptions = {}) {
    const result = await this.client.api.channels //
      .getArchivedThreads(this.#channel.id, isPrivate ? 'private' : 'public', {
        before: before?.toISOString(),
        limit,
      });

    return {
      ...ThreadManager[' list'](this.client, result, this.#channel.guildId),
      hasMore: result.has_more,
    };
  }

  /**
   * Fetches archived private threads the bot has joined, keyed by ID, newest first. Does not
   * require Manage Threads.
   */
  async fetchJoinedArchived(options: ThreadManager.JoinedArchivedOptions = {}) {
    const result = await this.client.api.channels //
      .getJoinedPrivateArchivedThreads(this.#channel.id, options);

    return {
      ...ThreadManager[' list'](this.client, result, this.#channel.guildId),
      hasMore: result.has_more,
    };
  }

  /**
   * Creates a forum or media post, or a standalone thread in other channels. Standalone threads
   * default to private unless `type` specifies otherwise. Use `message.startThread` to attach a
   * thread to a message.
   *
   * @param reason Reason recorded in the audit log.
   */
  async create(options: ThreadManager.CreateOptions<Type>, reason?: string) {
    const isPost = 'message' in options;
    const data = await (isPost
      ? this.#createPost(options as ThreadManager.PostOptions, reason)
      : this.client.api.channels.createThread(
          this.#channel.id,
          Payload.write<RESTPostAPIChannelThreadsJSONBody>(options),
          undefined,
          { reason },
        ));
    return this.client.channels[' cache'].add(data) as ThreadChannel;
  }

  async #createPost({ message, ...options }: ThreadManager.PostOptions, reason?: string) {
    const body = {
      ...Payload.write<Omit<StartForumThreadOptions, 'message'>>(options),
      message: Message[' body']<StartForumThreadOptions['message']>(message),
    };
    return this.client.api.channels.createForumThread(this.#channel.id, body, { reason });
  }
}
