import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { StartForumThreadOptions } from '@discordjs/core/http-only';
import type {
  ChannelType,
  RESTPostAPIChannelThreadsJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { WrongChannelError } from '#/errors/wrong-channel-error.js';
import type { Channel } from '#/structures/channels/channel.js';
import type { GuildThreadedChannel } from '#/structures/channels/guild-threaded-channel.js';
import type { ThreadChannel } from '#/structures/channels/thread-channel.js';
import type { PartialGuild } from '#/structures/guild.js';
import { Message } from '#/structures/message.js';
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
    const siblings = this.client.channels['~cache'].in(guildId ?? '') as ReadonlyCollection<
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

  /** Fetches the channel's active threads, keyed by ID. */
  async fetchActive() {
    // Discord only lists active threads for a whole guild
    const guild: PartialGuild | undefined =
      this.#channel.guild ?? (await this.#channel.fetch()).guild;
    const threads = await guild!.channels.fetchActiveThreads();
    return threads.filter(({ parentId }) => parentId === this.#channel.id);
  }

  /** Fetches up to 100 archived threads keyed by ID, most recently archived first. */
  async fetchArchived({ private: isPrivate, before, limit }: ThreadManager.ArchivedOptions = {}) {
    const { threads } = await this.client.api.channels //
      .getArchivedThreads(this.#channel.id, isPrivate ? 'private' : 'public', {
        before: before?.toISOString(),
        limit,
      });

    return new Collection(
      threads.map((data) => {
        return [data.id, this.client.channels['~cache'].add(data as Channel.Data) as ThreadChannel];
      }),
    );
  }

  /**
   * Fetches archived private threads the bot has joined, keyed by ID, newest first. Does not
   * require Manage Threads.
   */
  async fetchJoinedArchived(options: ThreadManager.JoinedArchivedOptions = {}) {
    const { threads } = await this.client.api.channels //
      .getJoinedPrivateArchivedThreads(this.#channel.id, options);

    return new Collection(
      threads.map((data) => {
        return [data.id, this.client.channels['~cache'].add(data as Channel.Data) as ThreadChannel];
      }),
    );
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
    return this.client.channels['~cache'].add(data) as ThreadChannel;
  }

  async #createPost({ message, ...options }: ThreadManager.PostOptions, reason?: string) {
    const body = {
      ...Payload.write<Omit<StartForumThreadOptions, 'message'>>(options),
      message: Message['~body']<StartForumThreadOptions['message']>(message),
    };
    return this.client.api.channels.createForumThread(this.#channel.id, body, { reason });
  }
}
