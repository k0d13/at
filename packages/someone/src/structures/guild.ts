import { Collection, type ReadonlyCollection } from '@discordjs/collection';
import type { BaseImageURLOptions, ImageURLOptions } from '@discordjs/rest';
import type {
  APIGuild,
  AuditLogEvent,
  GuildWidgetStyle,
  RESTGetAPIGuildMessagesSearchQuery,
  RESTPatchAPIGuildJSONBody,
  RESTPatchAPIGuildWelcomeScreenJSONBody,
  RESTPatchAPIGuildWidgetSettingsJSONBody,
  RESTPostAPIGuildTemplatesJSONBody,
  RESTPutAPIGuildOnboardingJSONBody,
  Snowflake,
} from 'discord-api-types/v10';
import { AutoModerationRuleManager } from '#/managers/auto-moderation-rule-manager.js';
import { BanManager } from '#/managers/ban-manager.js';
import { EmojiManager } from '#/managers/emoji-manager.js';
import { GuildChannelManager } from '#/managers/guild-channel-manager.js';
import { GuildMemberManager } from '#/managers/guild-member-manager.js';
import { InviteManager } from '#/managers/invite-manager.js';
import { PresenceManager } from '#/managers/presence-manager.js';
import { RoleManager } from '#/managers/role-manager.js';
import { ScheduledEventManager } from '#/managers/scheduled-event-manager.js';
import { SoundboardSoundManager } from '#/managers/soundboard-sound-manager.js';
import { StickerManager } from '#/managers/sticker-manager.js';
import { ThreadManager } from '#/managers/thread-manager.js';
import { VoiceStateManager } from '#/managers/voice-state-manager.js';
import { PermissionsBitField } from '#/utils/bit-fields/permissions-bit-field.js';
import { SystemChannelFlagsBitField } from '#/utils/bit-fields/system-channel-flags-bit-field.js';
import { Payload } from '#/utils/payload.js';
import { AuditLogEntry } from './audit-log-entry.js';
import { AutoModerationRule } from './auto-moderation-rule.js';
import { BaseSnowflake } from './base-snowflake.js';
import { Base } from './base.js';
import type { Channel } from './channels/channel.js';
import type { ThreadChannel } from './channels/thread-channel.js';
import { GuildTemplate } from './guild-template.js';
import { Integration } from './integration.js';
import { Message } from './message.js';
import { Onboarding } from './onboarding.js';
import { Role } from './role.js';
import { ScheduledEvent } from './scheduled-event.js';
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
  get autoModerationRules(): AutoModerationRuleManager {
    return this[' keep']('autoModerationRules', new AutoModerationRuleManager(this));
  }
  get bans(): BanManager {
    return this[' keep']('bans', new BanManager(this));
  }
  get channels(): GuildChannelManager {
    return this[' keep']('channels', new GuildChannelManager(this));
  }
  get emojis(): EmojiManager {
    return this[' keep']('emojis', new EmojiManager(this));
  }
  get invites(): InviteManager {
    return this[' keep']('invites', new InviteManager(this));
  }
  get members(): GuildMemberManager {
    return this[' keep']('members', new GuildMemberManager(this));
  }
  get presences(): PresenceManager {
    return this[' keep']('presences', new PresenceManager(this));
  }
  get roles(): RoleManager {
    return this[' keep']('roles', new RoleManager(this));
  }
  get scheduledEvents(): ScheduledEventManager {
    return this[' keep']('scheduledEvents', new ScheduledEventManager(this));
  }
  get soundboardSounds(): SoundboardSoundManager {
    return this[' keep']('soundboardSounds', new SoundboardSoundManager(this));
  }
  get stickers(): StickerManager {
    return this[' keep']('stickers', new StickerManager(this));
  }
  get voiceStates(): VoiceStateManager {
    return this[' keep']('voiceStates', new VoiceStateManager(this));
  }

  override toString() {
    return this[' data'].name ?? this.id;
  }

  /**
   * Whether Discord reports a temporary outage for this guild. The bot remains a member during an
   * outage.
   */
  get unavailable() {
    return this[' data'].unavailable ?? false;
  }
  get name(): Data['name'] {
    return this[' data'].name;
  }
  get icon(): Data['icon'] {
    return this[' data'].icon;
  }

  /** Returns the guild icon URL, if available. */
  iconUrl(options?: ImageURLOptions) {
    const hash = this[' data'].icon;
    return hash ? this.client.rest.cdn.icon(this.id, hash, options) : undefined;
  }

  get splash(): Data['splash'] {
    return this[' data'].splash;
  }

  /** Returns the invite splash image URL, if available. */
  splashUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].splash;
    return hash ? this.client.rest.cdn.splash(this.id, hash, options) : undefined;
  }

  get discoverySplash(): Data['discovery_splash'] {
    return this[' data'].discovery_splash;
  }

  /** Returns the discovery splash image URL, if available. */
  discoverySplashUrl(options?: BaseImageURLOptions) {
    const hash = this[' data'].discovery_splash;
    return hash ? this.client.rest.cdn.discoverySplash(this.id, hash, options) : undefined;
  }

  get banner(): Data['banner'] {
    return this[' data'].banner;
  }

  /** Returns the guild banner URL, if available. */
  bannerUrl(options?: ImageURLOptions) {
    const hash = this[' data'].banner;
    return hash ? this.client.rest.cdn.banner(this.id, hash, options) : undefined;
  }

  get description(): Data['description'] {
    return this[' data'].description;
  }
  get features(): Data['features'] {
    return this[' data'].features;
  }
  get verificationLevel(): Data['verification_level'] {
    return this[' data'].verification_level;
  }

  get nsfwLevel(): Data['nsfw_level'] {
    return this[' data'].nsfw_level;
  }

  /** Preferred locale for a Community guild. */
  get preferredLocale(): Data['preferred_locale'] {
    return this[' data'].preferred_locale;
  }
  get boostTier(): Data['premium_tier'] {
    return this[' data'].premium_tier;
  }
  get boostCount(): Data['premium_subscription_count'] {
    return this[' data'].premium_subscription_count;
  }
  get vanityUrlCode(): Data['vanity_url_code'] {
    return this[' data'].vanity_url_code;
  }

  /** Whether the current user owns the guild, when supplied by Discord. */
  get owner() {
    return this[' data'].owner;
  }

  /** Guild permissions for the current user, as returned by the guild list. */
  get permissions() {
    const { permissions } = this[' data'];
    return permissions === undefined ? undefined : new PermissionsBitField(BigInt(permissions));
  }

  /** Application that created this guild, if any. */
  get applicationId() {
    return this[' data'].application_id;
  }

  /** Welcome screen included with an invite. */
  get welcomeScreen() {
    const { welcome_screen } = this[' data'];
    return welcome_screen && new WelcomeScreen(this.client, welcome_screen, this);
  }

  /** Approximate member count, available on previews or when fetching with counts. */
  get memberCount(): Data['approximate_member_count'] {
    return this[' data'].approximate_member_count;
  }

  /** Approximate online member count, available on previews or when fetching with counts. */
  get presenceCount(): Data['approximate_presence_count'] {
    return this[' data'].approximate_presence_count;
  }

  /** Returns the guild widget image URL. The widget must be enabled for the image to load. */
  widgetImageUrl(style?: GuildWidgetStyle) {
    const url = `https://discord.com/api/guilds/${this.id}/widget.png`;
    return style ? `${url}?style=${style}` : url;
  }

  override complete(): this is Guild {
    return this instanceof Guild;
  }

  // The cache keeps this object current. Any other one is only a snapshot
  ' isCached'(): boolean {
    return this.client.guilds.cache.get(this.id) === (this as PartialGuild);
  }

  /** Fetches the complete guild. */
  async fetch({ withCounts }: Guild.FetchOptions = {}): Promise<Guild> {
    return this.client.guilds.fetch(this, { force: true, withCounts });
  }

  /** Fetches up to 100 audit log entries per request, newest first. */
  async fetchAuditLog({ user, type, before, after, limit }: Guild.AuditLogOptions = {}) {
    const log = await this.client.api.guilds.getAuditLogs(this.id, {
      user_id: user && Base[' resolveId'](user),
      action_type: type,
      before,
      after,
      limit,
    });

    const users = new Collection(
      log.users.map((data) => [data.id, this.client.users[' cache'].add(data)]),
    );
    const entries = new Collection(
      log.audit_log_entries.map((entry) => {
        const actor = entry.user_id ? users.get(entry.user_id) : undefined;
        return [entry.id, new AuditLogEntry(this.client, entry, this, actor)] as const;
      }),
    );

    return {
      entries,
      users,
      // Commands can belong to other applications, so expose their definitions without edit methods
      applicationCommands: new Collection(
        log.application_commands.map((data) => [data.id, Payload.read(data)]),
      ),
      autoModerationRules: new Collection(
        log.auto_moderation_rules.map((data) => [
          data.id,
          new AutoModerationRule(this.client, data),
        ]),
      ),
      scheduledEvents: new Collection(
        log.guild_scheduled_events.map((data) => [data.id, new ScheduledEvent(this.client, data)]),
      ),
      integrations: new Collection(
        log.integrations.map((data) => [data.id, new Integration(this.client, data, this)]),
      ),
      threads: new Collection(
        log.threads.map((data) => [
          data.id,
          this.client.channels[' cache'].make({ ...data, guild_id: this.id }) as ThreadChannel,
        ]),
      ),
      webhooks: new Collection(
        log.webhooks.map((data) => [data.id, new Webhook(this.client, data)]),
      ),
    };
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

  /**
   * Searches guild messages, up to 25 results per request.
   *
   * @returns When `ready` is false, wait `retryAfter` seconds before retrying.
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
      channel_id: channels?.map((channel) => Base[' resolveId'](channel)),
      author_id: authors?.map((author) => Base[' resolveId'](author)),
      mentions: mentions?.map((user) => Base[' resolveId'](user)),
      max_id: before,
      min_id: after,
    });
    if (!('messages' in result)) {
      return { ready: false as const, ...Payload.read(result) };
    }

    // Each search match still comes in an array because Discord used to include surrounding
    // messages
    const messages = result.messages.flat().map((data) => {
      return [data.id, new Message(this.client, { ...data, guild_id: this.id })] as const;
    });

    const threads = ThreadManager[' list'](
      this.client,
      {
        threads: result.threads ?? [],
        members: result.members ?? [],
      },
      this.id,
    );
    return {
      ready: true as const,
      messages: new Collection(messages),
      total: result.total_results,
      doingDeepHistoricalIndex: result.doing_deep_historical_index,
      documentsIndexed: result.documents_indexed,
      ...threads,
    };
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
    return this[' copy']()[' patch'](data as Partial<Data>);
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
    return this[' copy']()[' patch']({ incidents_data: data } as Partial<Data>);
  }

  /** Leaves the guild. */
  async leave() {
    await this.client.api.users.leaveGuild(this.id);
  }

  /** Creates a template from the current guild configuration. */
  async createTemplate(options: GuildTemplate.Options) {
    const body = Payload.write<RESTPostAPIGuildTemplatesJSONBody>(options);
    const data = await this.client.api.guilds.createTemplate(this.id, body);
    return new GuildTemplate(this.client, data);
  }
}

export namespace Guild {
  /** Complete Discord guild payload. */
  export type Data = APIGuild & { unavailable?: boolean };

  /** Guild or guild ID. */
  export type Resolvable = Snowflake | PartialGuild;

  /** Options for refreshing a guild. */
  export interface FetchOptions {
    /** Request fresh member and presence counts, bypassing the cache. */
    withCounts?: boolean;
  }

  /** Editable guild settings. Supply images as their contents or data URIs. */
  export type EditOptions = Payload.Write<
    RESTPatchAPIGuildJSONBody,
    'icon' | 'splash' | 'discoverySplash' | 'banner'
  >;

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
}

/** A Discord guild, called a server in the Discord app. */
export class Guild extends PartialGuild<Guild.Data> {
  // Old versions of a guild still share what is cached in it
  override ' copy'() {
    const copy = super[' copy']();
    copy[' keep']('members', this.members);
    copy[' keep']('presences', this.presences);
    copy[' keep']('roles', this.roles);
    copy[' keep']('voiceStates', this.voiceStates);
    return copy;
  }

  get ownerId() {
    return this[' data'].owner_id;
  }

  /** Channel for welcome messages and boost notices, if set. */
  get systemChannel() {
    return this.#textChannel(this[' data'].system_channel_id);
  }

  /** Automatic messages turned off in the system channel. */
  get systemChannelFlags() {
    return new SystemChannelFlagsBitField(this[' data'].system_channel_flags);
  }

  /** Rules channel of a Community guild, if set. */
  get rulesChannel() {
    return this.#textChannel(this[' data'].rules_channel_id);
  }

  /** Channel where moderators of a Community guild receive notices from Discord, if set. */
  get publicUpdatesChannel() {
    return this.#textChannel(this[' data'].public_updates_channel_id);
  }

  /** Channel where moderators of a Community guild receive safety alerts, if set. */
  get safetyAlertsChannel() {
    return this.#textChannel(this[' data'].safety_alerts_channel_id);
  }

  /** Voice channel for inactive members, if set. */
  get afkChannel() {
    const id = this[' data'].afk_channel_id;
    return id ? this.client.channels[' getVoice']({ id, guild_id: this.id }) : undefined;
  }

  /** Seconds of inactivity before a member moves to the AFK channel. */
  get afkTimeout() {
    return this[' data'].afk_timeout;
  }

  get widgetEnabled() {
    return this[' data'].widget_enabled ?? false;
  }

  /** Channel that the widget invites people to, if set. */
  get widgetChannel() {
    const id = this[' data'].widget_channel_id;
    return id ? this.client.channels[' get']({ id, guild_id: this.id }) : undefined;
  }

  /** Whether moderators need two-factor authentication. */
  get mfaLevel() {
    return this[' data'].mfa_level;
  }
  get defaultMessageNotifications() {
    return this[' data'].default_message_notifications;
  }

  /** Whose media Discord scans for explicit content. */
  get explicitContentFilter() {
    return this[' data'].explicit_content_filter;
  }

  /** Whether the channel list shows progress towards the next boost tier. */
  get boostProgressBarEnabled() {
    return this[' data'].premium_progress_bar_enabled;
  }

  get maxMembers() {
    return this[' data'].max_members;
  }

  /** Maximum number of online members. Discord sends it only for the largest guilds. */
  get maxPresences() {
    return this[' data'].max_presences ?? undefined;
  }

  /** Maximum number of people in a voice channel while someone shares video. */
  get maxVideoChannelUsers() {
    return this[' data'].max_video_channel_users;
  }

  /** Maximum number of people in a stage channel while someone shares video. */
  get maxStageVideoChannelUsers() {
    return this[' data'].max_stage_video_channel_users;
  }

  /** Time when invites resume, or `undefined` if invites are active. */
  get invitesDisabledUntil() {
    const until = this[' data'].incidents_data?.invites_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  /** Time when member direct messages resume, or `undefined` if unrestricted. */
  get dmsDisabledUntil() {
    const until = this[' data'].incidents_data?.dms_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  override async fetch({ withCounts }: Guild.FetchOptions = {}) {
    const data = await this.client.api.guilds.get(this.id, { with_counts: withCounts });
    this[' patch'](data);
    return this;
  }

  // Cached channel or a partial one that still supports sending messages
  #textChannel(id: Snowflake | null | undefined) {
    return id ? this.client.channels[' getText']({ id, guild_id: this.id }) : undefined;
  }

  // For cached guilds, only the role manager tracks changes after the initial payload
  get ' knownRoles'(): ReadonlyCollection<Snowflake, Role> {
    if (this[' isCached']()) return this.roles.cache;
    return new Collection(
      this[' data'].roles.map((data) => [data.id, new Role(this.client, data, this)]),
    );
  }

  // Fetch missing roles only when needed and omit any that have been deleted
  async ' fetchRoles'(ids: readonly Snowflake[]): Promise<ReadonlyCollection<Snowflake, Role>> {
    const known = this[' knownRoles'];
    return ids.every((id) => known.has(id)) ? known : this.roles.fetch();
  }

  /** Fetches the guild owner's user account. */
  async fetchOwner() {
    return this.client.users.fetch(this.ownerId);
  }
}
