import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { BaseImageURLOptions, ImageURLOptions } from '@discordjs/rest';
import type {
  APIGuild,
  AuditLogEvent,
  ChannelType,
  GuildWidgetStyle,
  RESTGetAPIGuildBansQuery,
  RESTGetAPIGuildMessagesSearchQuery,
  RESTPatchAPICurrentGuildMemberJSONBody,
  RESTPatchAPIGuildJSONBody,
  RESTPatchAPIGuildWelcomeScreenJSONBody,
  RESTPatchAPIGuildWidgetSettingsJSONBody,
  RESTPostAPIAutoModerationRuleJSONBody,
  RESTPostAPIGuildChannelJSONBody,
  RESTPostAPIGuildEmojiJSONBody,
  RESTPostAPIGuildScheduledEventJSONBody,
  RESTPostAPIGuildSoundboardSoundJSONBody,
  RESTPostAPIGuildTemplatesJSONBody,
  RESTPutAPIGuildBanJSONBody,
  RESTPutAPIGuildOnboardingJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { GuildMemberManager } from '#/managers/guild-member-manager.js';
import { RoleManager } from '#/managers/role-manager.js';
import { VoiceStateManager } from '#/managers/voice-state-manager.js';
import { Payload } from '#/utils/payload.js';
import { AuditLogEntry } from './audit-log-entry.js';
import { AutoModerationRule } from './auto-moderation-rule.js';
import { Ban } from './ban.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import type { ThreadChannel } from './channels/thread-channel.js';
import { Emoji } from './emoji.js';
import { type GuildMember, PartialGuildMember } from './guild-member.js';
import { GuildTemplate } from './guild-template.js';
import { Integration } from './integration.js';
import { Invite } from './invite.js';
import { Message } from './message.js';
import { Onboarding } from './onboarding.js';
import { PartialRole, Role } from './role.js';
import { ScheduledEvent } from './scheduled-event.js';
import { SoundboardSound } from './soundboard-sound.js';
import { Sticker } from './sticker.js';
import type { User } from './user.js';
import { Webhook } from './webhook.js';
import { WelcomeScreen } from './welcome-screen.js';

export namespace PartialGuild {
  /** Partial guild payload from Discord. */
  export type Data = Pick<APIGuild, 'id'> & Partial<Guild.Data>;
}

/** Partial guild data, which may contain only the guild ID. */
export class PartialGuild<
  Data extends PartialGuild.Data = PartialGuild.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return this['~data'].name ?? this.id;
  }

  /**
   * Whether Discord reports a temporary outage for this guild. The bot remains a member during an
   * outage.
   */
  get unavailable() {
    return this['~data'].unavailable ?? false;
  }
  get name(): Data['name'] {
    return this['~data'].name;
  }
  get icon(): Data['icon'] {
    return this['~data'].icon;
  }

  /** Returns the guild icon URL, if available. */
  iconUrl(options?: ImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.icon(this.id, hash, options) : undefined;
  }

  get splash(): Data['splash'] {
    return this['~data'].splash;
  }

  /** Returns the invite splash image URL, if available. */
  splashUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].splash;
    return hash ? this.client.rest.cdn.splash(this.id, hash, options) : undefined;
  }

  get discoverySplash(): Data['discovery_splash'] {
    return this['~data'].discovery_splash;
  }

  /** Returns the discovery splash image URL, if available. */
  discoverySplashUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].discovery_splash;
    return hash ? this.client.rest.cdn.discoverySplash(this.id, hash, options) : undefined;
  }

  get banner(): Data['banner'] {
    return this['~data'].banner;
  }

  /** Returns the guild banner URL, if available. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this['~data'].banner;
    return hash ? this.client.rest.cdn.banner(this.id, hash, options) : undefined;
  }

  get description(): Data['description'] {
    return this['~data'].description;
  }
  get features(): Data['features'] {
    return this['~data'].features;
  }
  get verificationLevel(): Data['verification_level'] {
    return this['~data'].verification_level;
  }

  /** Preferred locale for a Community guild. */
  get preferredLocale(): Data['preferred_locale'] {
    return this['~data'].preferred_locale;
  }
  get boostTier(): Data['premium_tier'] {
    return this['~data'].premium_tier;
  }
  get boostCount(): Data['premium_subscription_count'] {
    return this['~data'].premium_subscription_count;
  }
  get vanityUrlCode(): Data['vanity_url_code'] {
    return this['~data'].vanity_url_code;
  }

  /** Approximate member count, available on guilds returned by `fetchPreview`. */
  get memberCount(): Data['approximate_member_count'] {
    return this['~data'].approximate_member_count;
  }

  /** Approximate online member count, available on guilds returned by `fetchPreview`. */
  get presenceCount(): Data['approximate_presence_count'] {
    return this['~data'].approximate_presence_count;
  }

  /** Returns the guild widget image URL. The widget must be enabled for the image to load. */
  widgetImageUrl(style?: GuildWidgetStyle) {
    const url = `https://discord.com/api/guilds/${this.id}/widget.png`;
    return style ? `${url}?style=${style}` : url;
  }

  override complete(): this is Guild {
    return this instanceof Guild;
  }

  /** Fetches the complete guild. */
  async fetch(): Promise<Guild> {
    return this.client.guilds['~add'](await this.client.api.guilds.get(this.id));
  }

  /** Fetches the ban record for a user. */
  async fetchBan(user: User.Resolvable) {
    const id = Base['~resolveId'](user);
    const data = await this.client.api.guilds.getMemberBan(this.id, id);
    return new Ban(this.client, data, this);
  }

  /** Fetches up to 1,000 bans per request, keyed by user ID. */
  async fetchBans(options: Guild.BansOptions = {}) {
    const bans = await this.client.api.guilds.getMemberBans(this.id, options);
    return new Collection(bans.map((data) => [data.user.id, new Ban(this.client, data, this)]));
  }

  /** Fetches up to 100 audit log entries per request, newest first. */
  async fetchAuditLog({ user, type, before, after, limit }: Guild.AuditLogOptions = {}) {
    const log = await this.client.api.guilds.getAuditLogs(this.id, {
      user_id: user && Base['~resolveId'](user),
      action_type: type,
      before,
      after,
      limit,
    });

    return new Collection(
      log.audit_log_entries.map((entry) => {
        const data = { ...entry, user: log.users.find(({ id }) => id === entry.user_id) };
        return [entry.id, new AuditLogEntry(this.client, data, this)];
      }),
    );
  }

  /** Fetches an Auto Moderation rule. */
  async fetchAutoModerationRule(id: Snowflake) {
    const data = await this.client.api.guilds.getAutoModerationRule(this.id, id);
    return new AutoModerationRule(this.client, data);
  }

  /** Fetches all Auto Moderation rules. */
  async fetchAutoModerationRules() {
    const rules = await this.client.api.guilds.getAutoModerationRules(this.id);
    return new Collection(
      rules.map((data) => [data.id, new AutoModerationRule(this.client, data)]),
    );
  }

  /** Estimates how many members `prune` would remove. */
  async fetchPruneCount({ days, roles }: Guild.PruneOptions = {}) {
    const { pruned } = await this.client.api.guilds.getPruneCount(this.id, {
      days,
      include_roles: roles?.map((role) => Base['~resolveId'](role)).join(','),
    });
    return pruned;
  }

  /** Fetches a guild emoji. */
  async fetchEmoji(id: Snowflake) {
    const data = await this.client.api.guilds.getEmoji(this.id, id);
    return new Emoji(this.client, data as Emoji.Data, this);
  }

  /** Fetches all guild emojis. */
  async fetchEmojis() {
    const emojis = (await this.client.api.guilds.getEmojis(this.id)) as Emoji.Data[];
    return new Collection(emojis.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  /** Fetches a guild sticker. */
  async fetchSticker(id: Snowflake) {
    const data = await this.client.api.guilds.getSticker(this.id, id);
    return new Sticker(this.client, data);
  }

  /** Fetches all guild stickers. */
  async fetchStickers() {
    const stickers = await this.client.api.guilds.getStickers(this.id);
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /** Fetches a guild soundboard sound. */
  async fetchSoundboardSound(id: Snowflake) {
    const data = await this.client.api.guilds.getSoundboardSound(this.id, id);
    return new SoundboardSound(this.client, data);
  }

  /** Fetches all guild soundboard sounds. */
  async fetchSoundboardSounds() {
    const { items } = await this.client.api.guilds.getSoundboardSounds(this.id);
    return new Collection(
      items.map((data) => [data.sound_id, new SoundboardSound(this.client, data)]),
    );
  }

  /** Fetches a scheduled event with its interested user count. */
  async fetchScheduledEvent(id: Snowflake) {
    const data = await this.client.api.guilds //
      .getScheduledEvent(this.id, id, { with_user_count: true });
    return new ScheduledEvent(this.client, data);
  }

  /** Fetches scheduled events with their interested user counts. */
  async fetchScheduledEvents() {
    const events = await this.client.api.guilds //
      .getScheduledEvents(this.id, { with_user_count: true });
    return new Collection(events.map((data) => [data.id, new ScheduledEvent(this.client, data)]));
  }

  /** Fetches the guild's channels. */
  async fetchChannels() {
    const channels = await this.client.api.guilds.getChannels(this.id);

    return new Collection(
      channels.map((data) => {
        const channel = this.client.channels['~add']({ ...data, guild_id: this.id });
        return [data.id, channel as Channel.Guild];
      }),
    );
  }

  /** Fetches all active threads. */
  async fetchActiveThreads() {
    const { threads } = await this.client.api.guilds.getActiveThreads(this.id);

    return new Collection(
      threads.map((data) => {
        const thread = { ...(data as Channel.Data), guild_id: this.id };
        return [data.id, this.client.channels['~add'](thread) as ThreadChannel];
      }),
    );
  }

  /** Fetches the guild's invites. */
  async fetchInvites() {
    const invites = await this.client.api.guilds.getInvites(this.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  /** Fetches the vanity invite code and its use count. */
  async fetchVanityUrl() {
    const { code, uses } = await this.client.api.guilds.getVanityURL(this.id);
    return { code: code ?? undefined, uses };
  }

  /** Fetches the guild's webhooks. */
  async fetchWebhooks() {
    const webhooks = await this.client.api.guilds.getWebhooks(this.id);
    return new Collection(webhooks.map((data) => [data.id, new Webhook(this.client, data)]));
  }

  /** Fetches up to 50 integrations, including connected bots. */
  async fetchIntegrations() {
    const integrations = await this.client.api.guilds.getIntegrations(this.id);
    return new Collection(
      integrations.map((data) => [data.id, new Integration(this.client, data, this)]),
    );
  }

  /** Fetches templates created from this guild, keyed by code. */
  async fetchTemplates() {
    const templates = await this.client.api.guilds.getTemplates(this.id);
    return new Collection(
      templates.map((data) => [data.code, new GuildTemplate(this.client, data)]),
    );
  }

  /** Fetches onboarding prompts and default channels. */
  async fetchOnboarding() {
    return new Onboarding(this.client, await this.client.api.guilds.getOnboarding(this.id));
  }

  /** Fetches the guild's welcome screen. */
  async fetchWelcomeScreen() {
    const data = await this.client.api.guilds.getWelcomeScreen(this.id);
    return new WelcomeScreen(this.client, data, this);
  }

  /** Fetches the public guild widget data, available while the widget is enabled. */
  async fetchWidget() {
    return Payload.read(await this.client.api.guilds.getWidget(this.id));
  }

  /** Fetches the widget's enabled state and invite channel. */
  async fetchWidgetSettings() {
    return Payload.read(await this.client.api.guilds.getWidgetSettings(this.id));
  }

  /** Fetches the voice regions available to this guild. */
  async fetchVoiceRegions() {
    return Payload.read(await this.client.api.guilds.getVoiceRegions(this.id));
  }

  /** Counts members by role ID, excluding the `@everyone` role. */
  async fetchRoleMemberCounts() {
    const counts = await this.client.api.guilds.getRoleMemberCounts(this.id);
    return new Collection<Snowflake, number>(Object.entries(counts));
  }

  /**
   * Searches guild messages, up to 25 results per request.
   *
   * @returns `undefined` while Discord is indexing the guild. Retry after indexing completes.
   */
  async searchMessages({
    channels,
    authors,
    mentions,
    before,
    after,
    ...options
  }: Guild.SearchOptions = {}) {
    const result = await this.client.api.guilds.searchForMessages(this.id, {
      ...Payload.write<RESTGetAPIGuildMessagesSearchQuery>(options),
      channel_id: channels?.map((channel) => Base['~resolveId'](channel)),
      author_id: authors?.map((author) => Base['~resolveId'](author)),
      mentions: mentions?.map((user) => Base['~resolveId'](user)),
      max_id: before,
      min_id: after,
    });
    if (!('messages' in result)) return undefined;

    // Each search match still comes in an array because Discord used to include surrounding
    // messages
    const messages = result.messages.flat().map((data) => {
      return [data.id, new Message(this.client, { ...data, guild_id: this.id })] as const;
    });

    return { messages: new Collection(messages), total: result.total_results };
  }

  /**
   * Updates the guild's settings.
   *
   * @param reason Reason recorded in the audit log.
   * @returns A new guild object. The original is unchanged.
   */
  async edit(options: Guild.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .edit(this.id, Payload.write(options), { reason });
    return this['~copy']()['~patch'](data as Partial<Data>);
  }

  /**
   * Updates the bot's guild profile. Supply images as data URIs such as
   * `data:image/png;base64,...`.
   */
  async editMe(
    options: Guild.EditMeOptions,
    reason?: string,
  ): Promise<GuildMember | PartialGuildMember> {
    const body = Payload.write<RESTPatchAPICurrentGuildMemberJSONBody>(options);
    const data = await this.client.api.users //
      .editCurrentGuildMember(this.id, body, { reason });
    if (this.complete()) return this.members['~make'](data);
    return new PartialGuildMember(this.client, data, this);
  }

  /** Updates onboarding settings. Supplying `prompts` replaces the entire prompt list. */
  async editOnboarding(options: Onboarding.EditOptions, reason?: string) {
    const body = Payload.write<RESTPutAPIGuildOnboardingJSONBody>(options);
    const data = await this.client.api.guilds.editOnboarding(this.id, body, { reason });
    return new Onboarding(this.client, data);
  }

  /** Updates the guild's welcome screen. */
  async editWelcomeScreen(options: WelcomeScreen.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildWelcomeScreenJSONBody>(options);
    const data = await this.client.api.guilds.editWelcomeScreen(this.id, body, { reason });
    return new WelcomeScreen(this.client, data, this);
  }

  /** Updates the widget's enabled state or invite channel. */
  async editWidgetSettings(options: Guild.WidgetOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildWidgetSettingsJSONBody>(options);
    return Payload.read(await this.client.api.guilds.editWidgetSettings(this.id, body, { reason }));
  }

  /**
   * Pauses invites or direct messages between members for up to 24 hours. Set both deadlines
   * explicitly because Discord leaves the behaviour of omitted fields unspecified. Use `null` to
   * lift a restriction.
   *
   * @returns A new guild object. The original is unchanged.
   */
  async editIncidentActions({
    invitesDisabledUntil,
    dmsDisabledUntil,
  }: Guild.IncidentActionsOptions) {
    const data = await this.client.api.guilds.editIncidentActions(this.id, {
      invites_disabled_until: invitesDisabledUntil && invitesDisabledUntil.toISOString(),
      dms_disabled_until: dmsDisabledUntil && dmsDisabledUntil.toISOString(),
    });
    return this['~copy']()['~patch']({ incidents_data: data } as Partial<Data>);
  }

  /** Leaves the guild. */
  async leave() {
    await this.client.api.users.leaveGuild(this.id);
  }

  /** Creates a guild channel. Defaults to a text channel when `type` is omitted. */
  async createChannel<Type extends Guild.ChannelType = ChannelType.GuildText>(
    options: Guild.ChannelOptions<Type>,
    reason?: string,
  ) {
    const data = await this.client.api.guilds //
      .createChannel(this.id, Payload.write(options), { reason });
    return this.client.channels['~add'](data) as Channel.Types[Type];
  }

  /** Reorders or moves channels. Only include the channels that need to move. */
  async moveChannels(moves: readonly Guild.ChannelMove[], reason?: string) {
    const body = moves.map(({ channel, position, parent, syncPermissions }) => ({
      id: Base['~resolveId'](channel),
      position,
      parent_id: parent && Base['~resolveId'](parent),
      lock_permissions: syncPermissions,
    }));
    await this.client.api.guilds.setChannelPositions(this.id, body, { reason });
  }

  /** Updates role positions. */
  async moveRoles(moves: readonly Guild.RoleMove[], reason?: string) {
    const body = moves.map(({ role, position }) => ({
      id: Base['~resolveId'](role),
      position,
    }));

    await this.client.api.guilds.setRolePositions(this.id, body, { reason });
  }

  /** Creates a role. */
  async createRole(options: Role.Options = {}, reason?: string): Promise<PartialRole> {
    const data = await this.client.api.guilds //
      .createRole(this.id, Role['~body'](options), { reason });
    return new PartialRole(this.client, data, this);
  }

  /** Creates a custom emoji. */
  async createEmoji(options: Emoji.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildEmojiJSONBody>(options);
    const data = await this.client.api.guilds.createEmoji(this.id, body, { reason });
    return new Emoji(this.client, data as Emoji.Data, this);
  }

  /** Creates a scheduled event. */
  async createScheduledEvent(options: ScheduledEvent.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds.createScheduledEvent(this.id, body, { reason });
    return new ScheduledEvent(this.client, data);
  }

  /** Creates a soundboard sound. */
  async createSoundboardSound(options: SoundboardSound.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds.createSoundboardSound(this.id, body, { reason });
    return new SoundboardSound(this.client, data);
  }

  /** Creates a sticker. */
  async createSticker(options: Sticker.Options, reason?: string) {
    const data = await this.client.api.guilds.createSticker(this.id, options, { reason });
    return new Sticker(this.client, data);
  }

  /** Creates a template from the current guild configuration. */
  async createTemplate(options: GuildTemplate.Options) {
    const body = Payload.write<RESTPostAPIGuildTemplatesJSONBody>(options);
    const data = await this.client.api.guilds.createTemplate(this.id, body);
    return new GuildTemplate(this.client, data);
  }

  /** Creates an Auto Moderation rule. */
  async createAutoModerationRule(options: AutoModerationRule.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .createAutoModerationRule(this.id, body, { reason });
    return new AutoModerationRule(this.client, data);
  }

  /** Updates the bot's voice state in a stage channel. */
  async editVoiceState({ channel, suppressed, requestToSpeakAt }: Guild.VoiceStateOptions) {
    await this.client.api.voice.editVoiceState(this.id, {
      channel_id: channel && Base['~resolveId'](channel),
      suppress: suppressed,
      request_to_speak_timestamp: requestToSpeakAt && requestToSpeakAt.toISOString(),
    });
  }

  /** Bans a user, including someone who has already left the guild. */
  async ban(user: User.Resolvable, options: Guild.BanOptions = {}, reason?: string) {
    const id = Base['~resolveId'](user);
    await this.client.api.guilds //
      .banUser(this.id, id, Payload.write<RESTPutAPIGuildBanJSONBody>(options), { reason });
  }

  /**
   * Bans up to 200 users in one request.
   *
   * @returns The result includes `failedIds` for users who were already banned or could not be
   *   banned.
   */
  async banMany(
    users: readonly User.Resolvable[],
    options: Guild.BanOptions = {},
    reason?: string,
  ) {
    const body = {
      ...Payload.write<RESTPutAPIGuildBanJSONBody>(options),
      user_ids: users.map((user) => Base['~resolveId'](user)),
    };

    const result = await this.client.api.guilds.bulkBanUsers(this.id, body, { reason });
    return { bannedIds: result.banned_users, failedIds: result.failed_users };
  }

  /**
   * Removes inactive members after the specified number of days, defaulting to 7. Members with
   * assigned roles are exempt unless all their roles are included in the request.
   */
  async prune({ days, roles }: Guild.PruneOptions = {}, reason?: string) {
    const body = {
      days,
      include_roles: roles?.map((role) => Base['~resolveId'](role)),
      // Skip the prune count because computing it can time out in large guilds
      compute_prune_count: false,
    };
    await this.client.api.guilds.beginPrune(this.id, body, { reason });
  }

  /** Lifts a user's ban. */
  async unban(user: User.Resolvable, reason?: string) {
    const id = Base['~resolveId'](user);
    await this.client.api.guilds.unbanUser(this.id, id, { reason });
  }
}

export namespace Guild {
  /** Complete Discord guild payload. */
  export type Data = APIGuild & { unavailable?: boolean };

  /** Guild or guild ID. */
  export type Resolvable = Snowflake | PartialGuild;

  /** Editable guild settings. */
  export type EditOptions = Payload.Write<RESTPatchAPIGuildJSONBody>;

  /** Guild-specific profile settings for the bot. */
  export type EditMeOptions = Payload.Body<RESTPatchAPICurrentGuildMemberJSONBody>;

  /** Channel types available for guild channel creation. */
  export type ChannelType = Extract<
    keyof Channel.Types,
    NonNullable<RESTPostAPIGuildChannelJSONBody['type']>
  >;

  /** Guild channel creation options. */
  export type ChannelOptions<Type extends ChannelType = ChannelType> =
    Payload.Write<RESTPostAPIGuildChannelJSONBody> & { type?: Type };

  /** Position and category changes for a guild channel. */
  export interface ChannelMove {
    /** Channel to move. */
    channel: Channel.Resolvable;
    /** New position in the ordering. */
    position?: number;
    /** Destination category. Pass `null` to remove the channel from its category. */
    parent?: Channel.Resolvable | null;
    /** Whether to copy the destination category's permission overwrites. */
    syncPermissions?: boolean;
  }

  /** Position change for a guild role. */
  export interface RoleMove {
    /** Role to move. */
    role: Role.Resolvable;
    /** New position in the ordering. */
    position: number;
  }

  /** Audit log filters and pagination. */
  export interface AuditLogOptions {
    /** Restricts entries to actions performed by this user. */
    user?: User.Resolvable;
    /** Restricts entries to this action type. */
    type?: AuditLogEvent;
    /** Only entries before this entry ID. */
    before?: Snowflake;
    /** Only entries after this entry ID. */
    after?: Snowflake;
    /** Page size from 1 to 100. Defaults to 50. */
    limit?: number;
  }

  /** Filters for guild message search. */
  export type SearchOptions = Payload.Read<
    Omit<
      RESTGetAPIGuildMessagesSearchQuery,
      'channel_id' | 'author_id' | 'mentions' | 'max_id' | 'min_id'
    >
  > & {
    /** Restricts the search to these channels. */
    channels?: readonly Channel.Resolvable[];
    /** Restricts the search to these authors. */
    authors?: readonly User.Resolvable[];
    /** Matches messages mentioning these users. */
    mentions?: readonly User.Resolvable[];
    /** Only messages before this message ID. */
    before?: Snowflake;
    /** Only messages after this message ID. */
    after?: Snowflake;
  };

  /** Editable guild widget settings. */
  export type WidgetOptions = Payload.Body<RESTPatchAPIGuildWidgetSettingsJSONBody>;

  /** Temporary restrictions on invites and direct messages. */
  export interface IncidentActionsOptions {
    /** Time when invites resume. Pass `null` to restore them immediately. */
    invitesDisabledUntil?: Date | null;
    /**
     * Time when non-friends can exchange direct messages again. Pass `null` to restore messaging
     * immediately.
     */
    dmsDisabledUntil?: Date | null;
  }

  /** Changes to the bot's voice state in a stage channel. */
  export interface VoiceStateOptions {
    /** Stage channel the bot has joined. */
    channel?: Channel.Resolvable;
    /** Whether the bot is in the audience. */
    suppressed?: boolean;
    /** Time of the request to speak. Pass `null` to withdraw the request. */
    requestToSpeakAt?: Date | null;
  }

  /** Criteria for pruning inactive guild members. */
  export interface PruneOptions {
    /** Inactivity threshold in days, from 1 to 30. Defaults to 7. */
    days?: number;
    /** Additional roles whose members are eligible for pruning. */
    roles?: readonly Role.Resolvable[];
  }

  /** Filters and pagination for guild bans. */
  export type BansOptions = RESTGetAPIGuildBansQuery;

  /** Ban options, including deletion of recent messages. */
  export type BanOptions = Payload.Body<Pick<RESTPutAPIGuildBanJSONBody, 'delete_message_seconds'>>;
}

/** A Discord guild, called a server in the Discord app. */
export class Guild extends PartialGuild<Guild.Data> {
  readonly members = new GuildMemberManager(this);
  readonly roles = new RoleManager(this);
  readonly voiceStates = new VoiceStateManager(this);

  get ownerId() {
    return this['~data'].owner_id;
  }

  /** Time when invites resume, or `undefined` if invites are active. */
  get invitesDisabledUntil() {
    const until = this['~data'].incidents_data?.invites_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  /** Time when member direct messages resume, or `undefined` if unrestricted. */
  get dmsDisabledUntil() {
    const until = this['~data'].incidents_data?.dms_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  /** Guild emojis from the latest Discord payload, kept current by the gateway. */
  get emojis() {
    const emojis = this['~data'].emojis as Emoji.Data[];
    return new Collection(emojis.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  get stickers() {
    const stickers = this['~data'].stickers ?? [];
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  override async fetch() {
    const data = await this.client.api.guilds.get(this.id);
    this['~patch'](data);
    return this;
  }

  // Fetch missing roles only when needed and omit any that have been deleted
  async '~fetchRoles'(ids: readonly Snowflake[]): Promise<ReadonlyCollection<Snowflake, Role>> {
    const isCached = this.client.guilds.cache.get(this.id) === this;
    // For cached guilds, only the role manager tracks changes after the initial payload
    const known = isCached
      ? this.roles.cache
      : new Collection(
          this['~data'].roles.map((data) => [data.id, new Role(this.client, data, this)]),
        );

    return ids.every((id) => known.has(id)) ? known : this.roles.fetch();
  }

  /** Fetches the guild owner's user account. */
  async fetchOwner() {
    return this.client.users.fetch(this.ownerId);
  }

  override async createRole(options: Role.Options = {}, reason?: string) {
    const data = await this.client.api.guilds //
      .createRole(this.id, Role['~body'](options), { reason });
    return this.roles['~add'](data);
  }
}
