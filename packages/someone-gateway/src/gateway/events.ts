import {
  AuditLogEntry,
  AutoModerationExecution,
  AutoModerationRule,
  type BaseChannel,
  type Channel,
  type Client,
  type ClientUser,
  Emoji,
  Entitlement,
  type Guild,
  GuildMember,
  GuildVoiceChannel,
  type GuildVoicedChannel,
  Integration,
  Interaction,
  Message,
  PartialBan,
  PartialEmoji,
  PartialGuild,
  PartialGuildMember,
  PartialIntegration,
  PartialInvite,
  PartialMessage,
  PartialRole,
  PartialScheduledEvent,
  PartialSoundboardSound,
  PartialThreadMember,
  PartialUser,
  Payload,
  Presence,
  type Role,
  ScheduledEvent,
  SoundboardSound,
  StageInstance,
  Sticker,
  Subscription,
  type TextChannel,
  ThreadChannel,
  ThreadMember,
  type User,
  VoiceState,
} from 'atsomeone';
import {
  ChannelType,
  GatewayDispatchEvents,
  type GatewayDispatchPayload,
  PresenceUpdateStatus,
  type ReactionType,
  type Snowflake,
} from 'discord-api-types/v10';

export const Events = {
  ...GatewayDispatchEvents,
  /** Unprocessed Discord payload, sent for every event before the cache updates. */
  Raw: 'RAW',
  /** A shard connected or reconnected, and says whether it resumed without missing events. */
  ShardConnect: 'SHARD_CONNECT',
  /**
   * A connected shard lost its connection or was closed. It reconnects by itself unless the gateway
   * was destroyed or refused. Discord also asks for this every few hours.
   */
  ShardDisconnect: 'SHARD_DISCONNECT',
} as const;

// Raw Discord payloads by event name
export type RawEvents = {
  [Payload in GatewayDispatchPayload as Payload['t']]: Payload['d'];
};

// Handlers update the cache and build listener arguments. The last argument for updates is the
// previous value, if cached. Unhandled events pass through the Discord payload
export const handlers = {
  // A new session cannot replay missed events, so discard stale cache entries
  [Events.Ready](client, data, loading): [user: ClientUser] {
    const [shard, count] = data.shard ?? [0, 1];
    const ids = new Set(data.guilds.map((guild) => guild.id));
    for (const id of ids) loading.add(id);

    for (const id of client.guilds['~knownIds']()) {
      const mine = Number((BigInt(id) >> 22n) % BigInt(count)) === shard;
      if (mine && !ids.has(id)) client.guilds['~cache'].remove(id);
    }

    return [client['~setUser'](data.user)];
  },

  // GuildCreate also fires on startup and recovery. Neither counts as joining a guild
  [Events.GuildCreate](client, data, loading): [guild: Guild | PartialGuild, joined: boolean] {
    if (data.unavailable) {
      loading.add(data.id);
      const outage = { id: data.id, unavailable: true };
      const cached = client.guilds.cache.get(data.id);
      return [cached?.['~patch'](outage) ?? new PartialGuild(client, outage), false];
    }

    const joined = !loading.delete(data.id);

    // Keep these collections in their managers to avoid stale copies on the guild
    const {
      members,
      channels,
      threads,
      presences,
      voice_states: voiceStates,
      stage_instances: _stageInstances,
      guild_scheduled_events: _scheduledEvents,
      soundboard_sounds: _soundboardSounds,
      ...rest
    } = data;

    const guild = client.guilds['~cache'].add({ ...rest, unavailable: false });
    guild.roles['~cache'].replace(data.roles);
    guild.members['~cache'].replace(members);
    guild.voiceStates['~cache'].replace(
      voiceStates.map((state) => ({ ...state, guild_id: data.id })),
    );

    guild.presences['~cache'].replace(
      presences
        .filter(({ status }) => status !== PresenceUpdateStatus.Offline)
        .map((presence) => ({ ...presence, guild_id: data.id })),
    );

    // Channels share a client-wide cache. Replace only this guild's entries
    const all = [...channels, ...threads];
    const ids = new Set(all.map((channel) => channel.id));
    for (const id of client.channels['~cache'].in(data.id).keys()) {
      if (!ids.has(id)) client.channels['~cache'].remove(id);
    }

    for (const channel of all) client.channels['~cache'].add({ ...channel, guild_id: data.id });

    return [guild, joined];
  },

  [Events.GuildUpdate](client, data): [guild: Guild, old?: Guild] {
    return client.guilds['~cache'].update(data);
  },

  [Events.GuildDelete](client, data, loading): [guild: Guild | PartialGuild] {
    if (data.unavailable) {
      loading.add(data.id);
      const outage = { id: data.id, unavailable: true };
      const cached = client.guilds.cache.get(data.id);
      return [cached?.['~patch'](outage) ?? new PartialGuild(client, outage)];
    }

    loading.delete(data.id);

    return [client.guilds['~cache'].remove(data.id) ?? new PartialGuild(client, data)];
  },

  [Events.ChannelCreate](client, data): [channel: Channel.Guild] {
    return [client.channels['~cache'].add(data) as Channel.Guild];
  },

  [Events.ChannelUpdate](client, data): [channel: Channel.Guild, old?: Channel.Guild] {
    return client.channels['~cache'].update(data) as [Channel.Guild, Channel.Guild?];
  },

  [Events.ChannelDelete](client, data): [channel: Channel.Guild] {
    const channel = client.channels['~cache'].add(data) as Channel.Guild;
    client.channels['~cache'].remove(data.id);
    client['~messages'].removeIn(data.id);

    // Discord deletes child threads without sending separate deletion events
    for (const thread of client.channels.cache.values()) {
      const isInside = thread instanceof ThreadChannel && thread.parentId === data.id;
      if (!isInside) continue;

      client.channels['~cache'].remove(thread.id);
      client['~messages'].removeIn(thread.id);
    }

    return [channel];
  },

  [Events.ChannelPinsUpdate](
    client,
    data,
  ): [channel: Channel.Text | TextChannel<undefined>, old?: Channel.Text] {
    const { channel_id: id, guild_id, last_pin_timestamp } = data;
    const old = client.channels.cache.get(id)?.['~copy']() as Channel.Text | undefined;
    const channel = client.channels['~getText']({ id, guild_id });
    channel['~patch']({ last_pin_timestamp });
    return [channel, old];
  },

  [Events.VoiceChannelStatusUpdate](
    client,
    data,
  ): [channel: GuildVoiceChannel, old?: GuildVoiceChannel] {
    const cached = client.channels.cache.get(data.id) as GuildVoiceChannel | undefined;
    const old = cached?.['~copy']();
    const type = ChannelType.GuildVoice;
    const channel =
      cached?.['~patch'](data) ?? new GuildVoiceChannel(client, { ...data, type }, false);

    return [channel, old];
  },

  [Events.VoiceChannelStartTimeUpdate](
    client,
    data,
  ): [channel: GuildVoiceChannel, old?: GuildVoiceChannel] {
    const cached = client.channels.cache.get(data.id) as GuildVoiceChannel | undefined;
    const old = cached?.['~copy']();
    const type = ChannelType.GuildVoice;
    const channel =
      cached?.['~patch'](data) ?? new GuildVoiceChannel(client, { ...data, type }, false);

    return [channel, old];
  },

  // Answers a request and covers only the channels with a status or an active voice session
  [Events.ChannelInfo](
    client,
    { guild_id, channels },
  ): [guild: Guild | PartialGuild, channels: GuildVoiceChannel[]] {
    const updated = channels.map((data) => {
      const cached = client.channels.cache.get(data.id) as GuildVoiceChannel | undefined;
      const type = ChannelType.GuildVoice;
      return (
        cached?.['~patch'](data) ??
        new GuildVoiceChannel(client, { ...data, guild_id, type }, false)
      );
    });

    return [client.guilds['~get']({ id: guild_id }), updated];
  },

  [Events.ThreadCreate](client, data): [thread: ThreadChannel] {
    return [client.channels['~cache'].add(data) as ThreadChannel];
  },

  [Events.ThreadUpdate](client, data): [thread: ThreadChannel, old?: ThreadChannel] {
    return client.channels['~cache'].update(data) as [ThreadChannel, ThreadChannel?];
  },

  [Events.ThreadDelete](client, data): [thread: ThreadChannel] {
    const cached = client.channels['~cache'].remove(data.id) as ThreadChannel | undefined;
    client['~messages'].removeIn(data.id);
    return [cached ?? new ThreadChannel(client, data, false)];
  },

  [Events.ThreadListSync](
    client,
    data,
  ): [data: Payload.Read<RawEvents[GatewayDispatchEvents.ThreadListSync]>] {
    for (const thread of data.threads) {
      client.channels['~cache'].add({ ...thread, guild_id: data.guild_id });
    }

    return [Payload.read(data)];
  },

  // Without the GuildMembers intent, Discord reports only the bot being added or removed
  [Events.ThreadMembersUpdate](
    client,
    data,
  ): [thread: ThreadChannel, added: ThreadMember[], removed: PartialThreadMember[]] {
    const { id, guild_id, member_count, added_members = [], removed_member_ids = [] } = data;
    const cached = client.channels.cache.get(id) as ThreadChannel | undefined;
    const thread =
      cached?.['~patch']({ member_count }) ??
      new ThreadChannel(client, { id, guild_id, member_count }, false);

    const guild = client.guilds.cache.get(guild_id);
    const added = added_members.map(({ presence, ...data }) => {
      client.users['~cache'].add(data.member.user);
      guild?.members['~cache'].add(data.member);
      if (presence) guild?.presences['~update']({ ...presence, guild_id });
      return new ThreadMember(client, data as ThreadMember.Data, thread);
    });

    const removed = removed_member_ids.map(
      (user_id) => new PartialThreadMember(client, { user_id }, thread),
    );

    return [thread, added, removed];
  },

  // Discord sends this only for the bot's own membership
  [Events.ThreadMemberUpdate](client, { guild_id, ...data }): [member: ThreadMember] {
    const id = data.id!;
    const cached = client.channels.cache.get(id) as ThreadChannel | undefined;
    const thread = cached ?? new ThreadChannel(client, { id, guild_id }, false);
    return [new ThreadMember(client, data as ThreadMember.Data, thread)];
  },

  [Events.GuildRoleCreate](client, data): [role: Role | PartialRole] {
    const guild = client.guilds.cache.get(data.guild_id);
    if (guild) return [guild.roles['~cache'].add(data.role)];
    return [new PartialRole(client, data.role, new PartialGuild(client, { id: data.guild_id }))];
  },

  [Events.GuildRoleUpdate](client, data): [role: Role | PartialRole, old?: Role] {
    const guild = client.guilds.cache.get(data.guild_id);
    if (guild) return guild.roles['~cache'].update(data.role);
    return [new PartialRole(client, data.role, new PartialGuild(client, { id: data.guild_id }))];
  },

  [Events.GuildRoleDelete](client, data): [role: Role | PartialRole] {
    const guild = client.guilds.cache.get(data.guild_id);
    const cached = guild?.roles['~cache'].remove(data.role_id);
    if (cached) return [cached];

    const partial = guild ?? new PartialGuild(client, { id: data.guild_id });
    return [new PartialRole(client, { id: data.role_id }, partial)];
  },

  [Events.GuildBanAdd](client, data): [ban: PartialBan] {
    const guild = client.guilds['~get']({ id: data.guild_id });
    return [new PartialBan(client, { user: data.user }, guild)];
  },

  [Events.GuildBanRemove](client, data): [ban: PartialBan] {
    const guild = client.guilds['~get']({ id: data.guild_id });
    return [new PartialBan(client, { user: data.user }, guild)];
  },

  [Events.GuildAuditLogEntryCreate](client, { guild_id: id, ...data }): [entry: AuditLogEntry] {
    return [new AuditLogEntry(client, data, client.guilds['~get']({ id }))];
  },

  [Events.AutoModerationRuleCreate](client, data): [rule: AutoModerationRule] {
    return [new AutoModerationRule(client, data)];
  },
  [Events.AutoModerationRuleUpdate](client, data): [rule: AutoModerationRule] {
    return [new AutoModerationRule(client, data)];
  },
  [Events.AutoModerationRuleDelete](client, data): [rule: AutoModerationRule] {
    return [new AutoModerationRule(client, data)];
  },

  // Discord sends one event per action the rule executes
  [Events.AutoModerationActionExecution](client, data): [execution: AutoModerationExecution] {
    return [new AutoModerationExecution(client, data)];
  },

  // These events contain the guild's complete emoji or sticker list
  [Events.GuildEmojisUpdate](
    client,
    data,
  ): [guild: Guild | PartialGuild, emojis: Emoji[], old?: Emoji[]] {
    const cached = client.guilds.cache.get(data.guild_id);
    const old = cached && [...cached.emojis.cache.values()];
    const guild =
      cached?.['~patch']({ emojis: data.emojis }) ??
      new PartialGuild(client, { id: data.guild_id });
    const emojis = data.emojis.map((emoji) => new Emoji(client, emoji as Emoji.Data, guild));

    return [guild, emojis, old];
  },

  [Events.GuildStickersUpdate](
    client,
    data,
  ): [guild: Guild | PartialGuild, stickers: Sticker[], old?: Sticker[]] {
    const cached = client.guilds.cache.get(data.guild_id);
    const old = cached && [...cached.stickers.cache.values()];
    const guild =
      cached?.['~patch']({ stickers: data.stickers }) ??
      new PartialGuild(client, { id: data.guild_id });
    const stickers = data.stickers.map((sticker) => new Sticker(client, sticker));

    return [guild, stickers, old];
  },

  [Events.GuildMemberAdd](
    client,
    { guild_id, ...data },
  ): [member: GuildMember | PartialGuildMember] {
    const guild = client.guilds.cache.get(guild_id);
    if (guild) return [guild.members['~cache'].add(data)];
    client.users['~cache'].add(data.user);
    return [new PartialGuildMember(client, data, new PartialGuild(client, { id: guild_id }))];
  },

  [Events.GuildMemberUpdate](
    client,
    { guild_id, ...data },
  ): [member: GuildMember | PartialGuildMember, old?: GuildMember] {
    const guild = client.guilds.cache.get(guild_id);
    const cached = guild?.members.cache.get(data.user.id);
    const old = cached?.['~copy']();
    client.users['~cache'].add(data.user);
    if (cached) return [cached['~patch'](data), old];

    const partial = guild ?? new PartialGuild(client, { id: guild_id });

    return [new PartialGuildMember(client, data, partial)];
  },

  [Events.GuildMemberRemove](client, data): [member: GuildMember | PartialGuildMember] {
    const guild = client.guilds.cache.get(data.guild_id);
    const cached = guild?.members['~cache'].remove(data.user.id);
    guild?.presences['~cache'].remove(data.user.id);
    if (cached) return [cached];

    const partial = guild ?? new PartialGuild(client, { id: data.guild_id });
    return [new PartialGuildMember(client, { user: data.user }, partial)];
  },

  [Events.GuildMembersChunk](
    client,
    data,
  ): [
    guild: Guild | PartialGuild,
    members: GuildMember[],
    data: Payload.Read<
      Omit<RawEvents[GatewayDispatchEvents.GuildMembersChunk], 'guild_id' | 'members' | 'presences'>
    >,
  ] {
    const { guild_id, members, presences = [], ...rest } = data;
    const guild = client.guilds['~get']({ id: guild_id });
    for (const presence of presences) guild.presences['~update']({ ...presence, guild_id });

    return [
      guild,
      members.map((member) => guild.members['~cache'].add(member)),
      Payload.read(rest),
    ];
  },

  // Fires once for each guild shared with the user
  [Events.PresenceUpdate](client, data): [presence: Presence, old?: Presence] {
    // The user has only an ID unless their profile changed
    client.users.cache.get(data.user.id)?.['~patch'](data.user);

    const guild = client.guilds.cache.get(data.guild_id);
    return guild ? guild.presences['~update'](data) : [new Presence(client, data)];
  },

  [Events.MessageCreate](client, data): [message: Message] {
    const { author, member, guild_id } = data;
    const guild = guild_id ? client.guilds.cache.get(guild_id) : undefined;
    if (member) guild?.members['~cache'].add({ ...member, user: author });

    return [client['~messages'].add(data)];
  },

  // Adding a link preview can trigger an update without changing the message text
  [Events.MessageUpdate](client, data): [message: Message, old?: Message] {
    return client['~messages'].update(data);
  },

  [Events.MessageDelete](client, data): [message: Message | PartialMessage] {
    return [client['~messages'].remove(data.id) ?? new PartialMessage(client, data)];
  },

  [Events.MessageDeleteBulk](
    client,
    data,
  ): [messages: (Message | PartialMessage)[], channel: Channel.Text | TextChannel<undefined>] {
    const { ids, channel_id, guild_id } = data;
    const channel = client.channels['~getText']({ id: channel_id, guild_id });
    const messages = ids.map((id) => {
      const cached = client['~messages'].remove(id);
      return cached ?? new PartialMessage(client, { id, channel_id, guild_id });
    });

    return [messages, channel];
  },

  [Events.MessageReactionAdd](
    client,
    data,
  ): [
    emoji: PartialEmoji,
    message: Message | PartialMessage,
    user: User | PartialUser,
    details: {
      type: ReactionType;
      burst: boolean;
      burstColors: string[] | undefined;
      member: GuildMember | undefined;
      messageAuthorId: Snowflake | undefined;
    },
  ] {
    const { message_id: id, channel_id, guild_id, user_id } = data;
    client['~messages'].entries.get(id)?.reactions['~add'](data);
    let member: GuildMember | undefined;
    if (guild_id && data.member) {
      const guild = client.guilds['~get']({ id: guild_id });
      member = guild.complete()
        ? guild.members['~cache'].add(data.member)
        : new GuildMember(client, data.member, guild);
    }
    const user = member?.user ?? client.users['~get']({ id: user_id });
    const message = client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id);

    return [
      new PartialEmoji(client, data.emoji),
      message,
      user,
      {
        type: data.type,
        burst: data.burst,
        burstColors: data.burst_colors,
        member,
        messageAuthorId: data.message_author_id,
      },
    ];
  },

  [Events.MessageReactionRemove](
    client,
    data,
  ): [
    emoji: PartialEmoji,
    message: Message | PartialMessage,
    user: User | PartialUser,
    details: { type: ReactionType; burst: boolean },
  ] {
    const { message_id: id, channel_id, guild_id, user_id } = data;
    client['~messages'].entries.get(id)?.reactions['~remove'](data);
    const user = client.users['~get']({ id: user_id });
    const message = client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id);

    return [
      new PartialEmoji(client, data.emoji),
      message,
      user,
      { type: data.type, burst: data.burst },
    ];
  },

  [Events.MessageReactionRemoveEmoji](
    client,
    data,
  ): [emoji: PartialEmoji, message: Message | PartialMessage] {
    const { message_id: id, channel_id, guild_id } = data;
    client['~messages'].entries.get(id)?.reactions['~removeAll'](data.emoji);
    const message = client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id);
    return [new PartialEmoji(client, data.emoji), message];
  },

  [Events.MessageReactionRemoveAll](client, data): [message: Message | PartialMessage] {
    const { message_id: id, channel_id, guild_id } = data;
    client['~messages'].entries.get(id)?.reactions['~removeAll']();
    return [client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id)];
  },

  // The event identifies the answer by ID. The poll is available on the message
  [Events.MessagePollVoteAdd](
    client,
    data,
  ): [answerId: number, message: Message | PartialMessage, user: User | PartialUser] {
    const { message_id: id, channel_id, guild_id, user_id } = data;
    const user = client.users['~get']({ id: user_id });

    return [
      data.answer_id,
      client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id),
      user,
    ];
  },

  [Events.MessagePollVoteRemove](
    client,
    data,
  ): [answerId: number, message: Message | PartialMessage, user: User | PartialUser] {
    const { message_id: id, channel_id, guild_id, user_id } = data;
    const user = client.users['~get']({ id: user_id });

    return [
      data.answer_id,
      client.channels['~getText']({ id: channel_id, guild_id }).messages['~get'](id),
      user,
    ];
  },

  // Only guild events include a member
  [Events.TypingStart](
    client,
    data,
  ): [
    channel: Channel.Text | TextChannel<undefined>,
    user: User | PartialUser,
    member?: GuildMember | PartialGuildMember,
  ] {
    const { channel_id, guild_id, user_id, member } = data;
    const channel = client.channels['~getText']({ id: channel_id, guild_id });
    if (!member || !guild_id) return [channel, client.users['~get']({ id: user_id })];

    const user = client.users['~cache'].add(member.user);
    const guild = client.guilds.cache.get(guild_id);
    if (guild) return [channel, user, guild.members['~cache'].add(member)];

    const partial = new PartialGuild(client, { id: guild_id });

    return [channel, user, new PartialGuildMember(client, member, partial)];
  },

  // Compare channel IDs to distinguish joins, moves and disconnects
  [Events.VoiceStateUpdate](client, data): [state: VoiceState, old?: VoiceState] {
    const state = data as VoiceState.Data;
    const guild = client.guilds.cache.get(state.guild_id);
    if (data.member) {
      client.users['~cache'].add(data.member.user);
      guild?.members['~cache'].add(data.member);
    }

    if (!guild) return [new VoiceState(client, state)];

    if (data.channel_id) return guild.voiceStates['~cache'].update(state);

    const left = guild.voiceStates['~cache'].remove(data.user_id);
    const old = left?.['~copy']();

    return [left?.['~patch'](state) ?? new VoiceState(client, state), old];
  },

  // An effect can include an emoji, a sound or both. Sound details live in the payload
  [Events.VoiceChannelEffectSend](
    client,
    data,
  ): [
    channel: Channel.Voice | GuildVoicedChannel<undefined>,
    user: User | PartialUser,
    emoji: PartialEmoji | undefined,
    data: Payload.Read<RawEvents[GatewayDispatchEvents.VoiceChannelEffectSend]>,
  ] {
    const { channel_id: id, guild_id, user_id, emoji } = data;

    return [
      client.channels['~getVoice']({ id, guild_id }),
      client.users['~get']({ id: user_id }),
      emoji ? new PartialEmoji(client, emoji) : undefined,
      Payload.read(data),
    ];
  },

  [Events.StageInstanceCreate](client, data): [stage: StageInstance] {
    return [new StageInstance(client, data)];
  },
  [Events.StageInstanceUpdate](client, data): [stage: StageInstance] {
    return [new StageInstance(client, data)];
  },
  [Events.StageInstanceDelete](client, data): [stage: StageInstance] {
    return [new StageInstance(client, data)];
  },

  [Events.GuildSoundboardSoundCreate](client, data): [sound: SoundboardSound] {
    return [new SoundboardSound(client, data)];
  },
  [Events.GuildSoundboardSoundUpdate](client, data): [sound: SoundboardSound] {
    return [new SoundboardSound(client, data)];
  },
  [Events.GuildSoundboardSoundDelete](client, data): [sound: PartialSoundboardSound] {
    return [new PartialSoundboardSound(client, data)];
  },

  // Discord can update several soundboard sounds in one event
  [Events.GuildSoundboardSoundsUpdate](
    client,
    data,
  ): [guild: Guild | PartialGuild, sounds: SoundboardSound[]] {
    const guild = client.guilds['~get']({ id: data.guild_id });
    return [guild, data.soundboard_sounds.map((sound) => new SoundboardSound(client, sound))];
  },

  [Events.GuildScheduledEventCreate](client, data): [event: ScheduledEvent] {
    return [new ScheduledEvent(client, data)];
  },
  [Events.GuildScheduledEventUpdate](client, data): [event: ScheduledEvent] {
    return [new ScheduledEvent(client, data)];
  },
  [Events.GuildScheduledEventDelete](client, data): [event: ScheduledEvent] {
    return [new ScheduledEvent(client, data)];
  },

  [Events.GuildScheduledEventUserAdd](
    client,
    data,
  ): [event: PartialScheduledEvent, user: User | PartialUser] {
    const { guild_scheduled_event_id: id, guild_id, user_id } = data;
    const user = client.users['~get']({ id: user_id });

    return [new PartialScheduledEvent(client, { id, guild_id }), user];
  },

  [Events.GuildScheduledEventUserRemove](
    client,
    data,
  ): [event: PartialScheduledEvent, user: User | PartialUser] {
    const { guild_scheduled_event_id: id, guild_id, user_id } = data;
    const user = client.users['~get']({ id: user_id });

    return [new PartialScheduledEvent(client, { id, guild_id }), user];
  },

  [Events.IntegrationCreate](client, { guild_id: id, ...data }): [integration: Integration] {
    return [new Integration(client, data, client.guilds['~get']({ id }))];
  },
  [Events.IntegrationUpdate](client, { guild_id: id, ...data }): [integration: Integration] {
    return [new Integration(client, data, client.guilds['~get']({ id }))];
  },
  [Events.IntegrationDelete](client, { guild_id: id, ...data }): [integration: PartialIntegration] {
    return [new PartialIntegration(client, data, client.guilds['~get']({ id }))];
  },

  // Discord identifies the guild but omits which integration changed and how
  [Events.GuildIntegrationsUpdate](client, { guild_id: id }): [guild: Guild | PartialGuild] {
    return [client.guilds['~get']({ id })];
  },

  [Events.InviteCreate](client, data): [invite: PartialInvite] {
    return [new PartialInvite(client, data)];
  },
  [Events.InviteDelete](client, data): [invite: PartialInvite] {
    return [new PartialInvite(client, data)];
  },

  // Discord identifies the channel but omits which webhook changed and how
  [Events.WebhooksUpdate](client, data): [channel: Channel | BaseChannel<undefined>] {
    const { channel_id: id, guild_id } = data;
    return [client.channels['~get']({ id, guild_id })];
  },

  [Events.InteractionCreate](client, data): [interaction: Interaction] {
    // Discord sends pings only over HTTP
    return [Interaction.create(client, data as Interaction.Data)];
  },

  [Events.EntitlementCreate](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  [Events.EntitlementUpdate](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },
  [Events.EntitlementDelete](client, data): [entitlement: Entitlement] {
    return [new Entitlement(client, data)];
  },

  [Events.SubscriptionCreate](client, data): [subscription: Subscription] {
    return [new Subscription(client, data)];
  },
  [Events.SubscriptionUpdate](client, data): [subscription: Subscription] {
    return [new Subscription(client, data)];
  },
  [Events.SubscriptionDelete](client, data): [subscription: Subscription] {
    return [new Subscription(client, data)];
  },

  [Events.UserUpdate](client, data): [user: ClientUser, old?: ClientUser] {
    const { user } = client;
    const old = user.complete() ? user['~copy']() : undefined;
    return [client['~setUser'](data), old];
  },
} satisfies {
  // Tracks existing guilds still awaiting their initial GuildCreate event
  [Name in keyof RawEvents]?: (
    client: Client,
    data: RawEvents[Name],
    loading: Set<string>,
  ) => unknown[];
};
