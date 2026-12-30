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
  /** What Discord sends of a partial guild. */
  export type Data = Pick<APIGuild, 'id'> & Partial<Guild.Data>;
}

/** A guild with only some of its data, which may be no more than its id. */
export class PartialGuild<
  Data extends PartialGuild.Data = PartialGuild.Data,
> extends BaseSnowflake<Data> {
  override toString() {
    return this['~data'].name ?? this.id;
  }

  /** Whether it is down in an outage, as opposed to the client no longer being in it. */
  get unavailable() {
    return this['~data'].unavailable ?? false;
  }
  get name(): Data['name'] {
    return this['~data'].name;
  }
  get icon(): Data['icon'] {
    return this['~data'].icon;
  }

  /** Get the URL of its icon, if it has one. */
  iconUrl(options?: ImageURLOptions) {
    const hash = this['~data'].icon;
    return hash ? this.client.rest.cdn.icon(this.id, hash, options) : undefined;
  }

  get splash(): Data['splash'] {
    return this['~data'].splash;
  }

  /** Get the URL of its invite splash, if it has one. */
  splashUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].splash;
    return hash ? this.client.rest.cdn.splash(this.id, hash, options) : undefined;
  }

  get discoverySplash(): Data['discovery_splash'] {
    return this['~data'].discovery_splash;
  }

  /** Get the URL of its discovery splash, if it has one. */
  discoverySplashUrl(options?: BaseImageURLOptions) {
    const hash = this['~data'].discovery_splash;
    return hash ? this.client.rest.cdn.discoverySplash(this.id, hash, options) : undefined;
  }

  get banner(): Data['banner'] {
    return this['~data'].banner;
  }

  /** Get the URL of its banner, if it has one. */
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

  /** The language it is set to, for guilds with the Community feature. */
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

  /** Approximate, and only on a guild from `fetchPreview`. */
  get memberCount(): Data['approximate_member_count'] {
    return this['~data'].approximate_member_count;
  }

  /** Approximate count of those online, only on a guild from `fetchPreview`. */
  get presenceCount(): Data['approximate_presence_count'] {
    return this['~data'].approximate_presence_count;
  }

  /** Get the URL of an image that shows the guild, which only works while its widget is on. */
  widgetImageUrl(style?: GuildWidgetStyle) {
    const url = `https://discord.com/api/guilds/${this.id}/widget.png`;
    return style ? `${url}?style=${style}` : url;
  }

  override complete(): this is Guild {
    return this instanceof Guild;
  }

  /** Fetch the whole guild. */
  async fetch(): Promise<Guild> {
    return this.client.guilds.fetch(this.id);
  }

  /** Fetch a user's ban. */
  async fetchBan(user: User.Resolvable) {
    const id = Base['~resolveId'](user);
    const data = await this.client.api.guilds.getMemberBan(this.id, id);
    return new Ban(this.client, data, this);
  }

  /** Fetch up to 1000 bans at a time, by user id. */
  async fetchBans(options: Guild.BansOptions = {}) {
    const bans = await this.client.api.guilds.getMemberBans(this.id, options);
    return new Collection(bans.map((data) => [data.user.id, new Ban(this.client, data, this)]));
  }

  /** Fetch entries of the audit log, newest first, up to 100 at a time. */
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

  /** Fetch an auto moderation rule. */
  async fetchAutoModerationRule(id: Snowflake) {
    const data = await this.client.api.guilds.getAutoModerationRule(this.id, id);
    return new AutoModerationRule(this.client, data);
  }

  /** Fetch every auto moderation rule. */
  async fetchAutoModerationRules() {
    const rules = await this.client.api.guilds.getAutoModerationRules(this.id);
    return new Collection(
      rules.map((data) => [data.id, new AutoModerationRule(this.client, data)]),
    );
  }

  /** Count the members that `prune` would remove. */
  async fetchPruneCount({ days, roles }: Guild.PruneOptions = {}) {
    const { pruned } = await this.client.api.guilds.getPruneCount(this.id, {
      days,
      include_roles: roles?.map((role) => Base['~resolveId'](role)).join(','),
    });
    return pruned;
  }

  /** Fetch one of its emojis. */
  async fetchEmoji(id: Snowflake) {
    const data = await this.client.api.guilds.getEmoji(this.id, id);
    return new Emoji(this.client, data as Emoji.Data, this);
  }

  /** Fetch all of its emojis. */
  async fetchEmojis() {
    const emojis = (await this.client.api.guilds.getEmojis(this.id)) as Emoji.Data[];
    return new Collection(emojis.map((data) => [data.id, new Emoji(this.client, data, this)]));
  }

  /** Fetch one of its stickers. */
  async fetchSticker(id: Snowflake) {
    const data = await this.client.api.guilds.getSticker(this.id, id);
    return new Sticker(this.client, data);
  }

  /** Fetch all of its stickers. */
  async fetchStickers() {
    const stickers = await this.client.api.guilds.getStickers(this.id);
    return new Collection(stickers.map((data) => [data.id, new Sticker(this.client, data)]));
  }

  /** Fetch one of its soundboard sounds. */
  async fetchSoundboardSound(id: Snowflake) {
    const data = await this.client.api.guilds.getSoundboardSound(this.id, id);
    return new SoundboardSound(this.client, data);
  }

  /** Fetch all of its soundboard sounds. */
  async fetchSoundboardSounds() {
    const { items } = await this.client.api.guilds.getSoundboardSounds(this.id);
    return new Collection(
      items.map((data) => [data.sound_id, new SoundboardSound(this.client, data)]),
    );
  }

  /** Fetch a scheduled event, with how many users are interested. */
  async fetchScheduledEvent(id: Snowflake) {
    const data = await this.client.api.guilds //
      .getScheduledEvent(this.id, id, { with_user_count: true });
    return new ScheduledEvent(this.client, data);
  }

  /** Fetch its scheduled events, each with how many users are interested. */
  async fetchScheduledEvents() {
    const events = await this.client.api.guilds //
      .getScheduledEvents(this.id, { with_user_count: true });
    return new Collection(events.map((data) => [data.id, new ScheduledEvent(this.client, data)]));
  }

  /** Fetch its channels. */
  async fetchChannels() {
    const channels = await this.client.api.guilds.getChannels(this.id);

    return new Collection(
      channels.map((data) => {
        const channel = this.client.channels['~add']({ ...data, guild_id: this.id });
        return [data.id, channel as Channel.Guild];
      }),
    );
  }

  /** Fetch every thread that is not archived. */
  async fetchActiveThreads() {
    const { threads } = await this.client.api.guilds.getActiveThreads(this.id);

    return new Collection(
      threads.map((data) => {
        const thread = { ...(data as Channel.Data), guild_id: this.id };
        return [data.id, this.client.channels['~add'](thread) as ThreadChannel];
      }),
    );
  }

  /** Fetch its invites. */
  async fetchInvites() {
    const invites = await this.client.api.guilds.getInvites(this.id);
    return new Collection(invites.map((data) => [data.code, new Invite(this.client, data)]));
  }

  /** Fetch the code of its vanity invite and how often it was used. */
  async fetchVanityUrl() {
    const { code, uses } = await this.client.api.guilds.getVanityURL(this.id);
    return { code: code ?? undefined, uses };
  }

  /** Fetch its webhooks. */
  async fetchWebhooks() {
    const webhooks = await this.client.api.guilds.getWebhooks(this.id);
    return new Collection(webhooks.map((data) => [data.id, new Webhook(this.client, data)]));
  }

  /** Fetch what is connected to it, such as bots, up to 50. */
  async fetchIntegrations() {
    const integrations = await this.client.api.guilds.getIntegrations(this.id);
    return new Collection(
      integrations.map((data) => [data.id, new Integration(this.client, data, this)]),
    );
  }

  /** Fetch the templates made from it, by code. */
  async fetchTemplates() {
    const templates = await this.client.api.guilds.getTemplates(this.id);
    return new Collection(
      templates.map((data) => [data.code, new GuildTemplate(this.client, data)]),
    );
  }

  /** Fetch what new members are asked. */
  async fetchOnboarding() {
    return new Onboarding(this.client, await this.client.api.guilds.getOnboarding(this.id));
  }

  /** Fetch what new members see first. */
  async fetchWelcomeScreen() {
    const data = await this.client.api.guilds.getWelcomeScreen(this.id);
    return new WelcomeScreen(this.client, data, this);
  }

  /** Fetch what its widget shows, which anyone can see while it is on. */
  async fetchWidget() {
    return Payload.read(await this.client.api.guilds.getWidget(this.id));
  }

  /** Fetch whether its widget is on, and the channel it invites to. */
  async fetchWidgetSettings() {
    return Payload.read(await this.client.api.guilds.getWidgetSettings(this.id));
  }

  /** Fetch the regions its voice channels can be set to. */
  async fetchVoiceRegions() {
    return Payload.read(await this.client.api.guilds.getVoiceRegions(this.id));
  }

  /** Count the members with each role, by role id. Leaves out @everyone. */
  async fetchRoleMemberCounts() {
    const counts = await this.client.api.guilds.getRoleMemberCounts(this.id);
    return new Collection<Snowflake, number>(Object.entries(counts));
  }

  /**
   * Search its messages, up to 25 at a time.
   *
   * @returns Undefined while Discord is still indexing the guild, so try again a little later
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

    // Each is in an array of its own, from when Discord also gave the messages around it
    const messages = result.messages.flat().map((data) => {
      return [data.id, new Message(this.client, { ...data, guild_id: this.id })] as const;
    });

    return { messages: new Collection(messages), total: result.total_results };
  }

  /**
   * Change the guild's settings.
   *
   * @param reason Shown in the audit log
   */
  async edit(options: Guild.EditOptions, reason?: string) {
    const data = await this.client.api.guilds //
      .edit(this.id, Payload.write(options), { reason });
    this['~patch'](data as Partial<Data>);
    return this;
  }

  /**
   * Change how the client itself looks in this guild.
   *
   * Images are data URIs, such as `data:image/png;base64,...`
   */
  async editMe(
    options: Guild.EditMeOptions,
    reason?: string,
  ): Promise<GuildMember | PartialGuildMember> {
    const body = Payload.write<RESTPatchAPICurrentGuildMemberJSONBody>(options);
    const data = await this.client.api.users //
      .editCurrentGuildMember(this.id, body, { reason });
    if (this.complete()) return this.members['~add'](data);
    return new PartialGuildMember(this.client, data, this);
  }

  /**
   * Change what new members are asked.
   *
   * Prompts replace all of those there are.
   */
  async editOnboarding(options: Onboarding.EditOptions, reason?: string) {
    const body = Payload.write<RESTPutAPIGuildOnboardingJSONBody>(options);
    const data = await this.client.api.guilds.editOnboarding(this.id, body, { reason });
    return new Onboarding(this.client, data);
  }

  /** Change what new members see first. */
  async editWelcomeScreen(options: WelcomeScreen.EditOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildWelcomeScreenJSONBody>(options);
    const data = await this.client.api.guilds.editWelcomeScreen(this.id, body, { reason });
    return new WelcomeScreen(this.client, data, this);
  }

  /** Turn its widget on or off, or change the channel it invites to. */
  async editWidgetSettings(options: Guild.WidgetOptions, reason?: string) {
    const body = Payload.write<RESTPatchAPIGuildWidgetSettingsJSONBody>(options);
    return Payload.read(await this.client.api.guilds.editWidgetSettings(this.id, body, { reason }));
  }

  /**
   * Stop invites or direct messages between members for up to 24 hours, such as in a raid.
   *
   * Discord does not say what happens to one that is left out, so give both to be sure.
   */
  async editIncidentActions({
    invitesDisabledUntil,
    dmsDisabledUntil,
  }: Guild.IncidentActionsOptions) {
    const data = await this.client.api.guilds.editIncidentActions(this.id, {
      invites_disabled_until: invitesDisabledUntil && invitesDisabledUntil.toISOString(),
      dms_disabled_until: dmsDisabledUntil && dmsDisabledUntil.toISOString(),
    });
    this['~patch']({ incidents_data: data } as Partial<Data>);
    return this;
  }

  /** Leave the guild. */
  async leave() {
    await this.client.api.users.leaveGuild(this.id);
    this.client.guilds['~remove'](this.id);
  }

  /** Create a channel, which is a text channel unless given a `type`. */
  async createChannel<Type extends Guild.ChannelType = ChannelType.GuildText>(
    options: Guild.ChannelOptions<Type>,
    reason?: string,
  ) {
    const data = await this.client.api.guilds //
      .createChannel(this.id, Payload.write(options), { reason });
    return this.client.channels['~add'](data) as Channel.Types[Type];
  }

  /** Change where channels are. Only the ones that move need to be given. */
  async moveChannels(moves: readonly Guild.ChannelMove[], reason?: string) {
    const body = moves.map(({ channel, position, parent, syncPermissions }) => ({
      id: Base['~resolveId'](channel),
      position,
      parent_id: parent && Base['~resolveId'](parent),
      lock_permissions: syncPermissions,
    }));
    await this.client.api.guilds.setChannelPositions(this.id, body, { reason });
  }

  /** Change the positions of roles. */
  async moveRoles(moves: readonly Guild.RoleMove[], reason?: string) {
    const body = moves.map(({ role, position }) => ({
      id: Base['~resolveId'](role),
      position,
    }));

    const roles = await this.client.api.guilds.setRolePositions(this.id, body, { reason });
    if (this.complete()) this.roles['~replace'](roles);
  }

  /** Create a role. */
  async createRole(options: Role.Options = {}, reason?: string): Promise<PartialRole> {
    const data = await this.client.api.guilds //
      .createRole(this.id, Role['~body'](options), { reason });
    return new PartialRole(this.client, data, this);
  }

  /** Create a custom emoji. */
  async createEmoji(options: Emoji.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildEmojiJSONBody>(options);
    const data = await this.client.api.guilds.createEmoji(this.id, body, { reason });
    return new Emoji(this.client, data as Emoji.Data, this);
  }

  /** Create a scheduled event. */
  async createScheduledEvent(options: ScheduledEvent.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildScheduledEventJSONBody>(options);
    const data = await this.client.api.guilds.createScheduledEvent(this.id, body, { reason });
    return new ScheduledEvent(this.client, data);
  }

  /** Create a soundboard sound. */
  async createSoundboardSound(options: SoundboardSound.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIGuildSoundboardSoundJSONBody>(options);
    const data = await this.client.api.guilds.createSoundboardSound(this.id, body, { reason });
    return new SoundboardSound(this.client, data);
  }

  /** Create a sticker. */
  async createSticker(options: Sticker.Options, reason?: string) {
    const data = await this.client.api.guilds.createSticker(this.id, options, { reason });
    return new Sticker(this.client, data);
  }

  /** Create a template from how the guild is now. */
  async createTemplate(options: GuildTemplate.Options) {
    const body = Payload.write<RESTPostAPIGuildTemplatesJSONBody>(options);
    const data = await this.client.api.guilds.createTemplate(this.id, body);
    return new GuildTemplate(this.client, data);
  }

  /** Create an auto moderation rule. */
  async createAutoModerationRule(options: AutoModerationRule.Options, reason?: string) {
    const body = Payload.write<RESTPostAPIAutoModerationRuleJSONBody>(options);
    const data = await this.client.api.guilds //
      .createAutoModerationRule(this.id, body, { reason });
    return new AutoModerationRule(this.client, data);
  }

  /** Change the client's own voice state in a stage channel. */
  async editVoiceState({ channel, suppressed, requestToSpeakAt }: Guild.VoiceStateOptions) {
    await this.client.api.voice.editVoiceState(this.id, {
      channel_id: channel && Base['~resolveId'](channel),
      suppress: suppressed,
      request_to_speak_timestamp: requestToSpeakAt && requestToSpeakAt.toISOString(),
    });
  }

  /** Ban a user, who does not need to be in the guild. */
  async ban(user: User.Resolvable, options: Guild.BanOptions = {}, reason?: string) {
    const id = Base['~resolveId'](user);
    await this.client.api.guilds //
      .banUser(this.id, id, Payload.write<RESTPutAPIGuildBanJSONBody>(options), { reason });
    if (this.complete()) this.members['~remove'](id);
  }

  /**
   * Ban up to 200 users at once.
   *
   * @returns `failedIds` has those already banned, or that the client cannot ban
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
    if (this.complete()) for (const id of result.banned_users) this.members['~remove'](id);

    return { bannedIds: result.banned_users, failedIds: result.failed_users };
  }

  /**
   * Remove members who have not been on for some days, 7 unless given.
   *
   * Those with any role are left alone, apart from the roles given.
   */
  async prune({ days, roles }: Guild.PruneOptions = {}, reason?: string) {
    const body = {
      days,
      include_roles: roles?.map((role) => Base['~resolveId'](role)),
      // Discord takes too long to count them in a large guild
      compute_prune_count: false,
    };
    await this.client.api.guilds.beginPrune(this.id, body, { reason });
  }

  /** Lift a user's ban. */
  async unban(user: User.Resolvable, reason?: string) {
    const id = Base['~resolveId'](user);
    await this.client.api.guilds.unbanUser(this.id, id, { reason });
  }
}

export namespace Guild {
  /** What Discord sends of a whole guild. */
  export type Data = APIGuild & { unavailable?: boolean };

  /** A guild, or its id. */
  export type Resolvable = Snowflake | PartialGuild;

  /** What can be changed about a guild. */
  export type EditOptions = Payload.Write<RESTPatchAPIGuildJSONBody>;

  /** How the client itself can look in a guild. */
  export type EditMeOptions = Payload.Body<RESTPatchAPICurrentGuildMemberJSONBody>;

  /** The types of channel that can be created in a guild. */
  export type ChannelType = Extract<
    keyof Channel.Types,
    NonNullable<RESTPostAPIGuildChannelJSONBody['type']>
  >;

  /** What a new channel can be given. */
  export type ChannelOptions<Type extends ChannelType = ChannelType> =
    Payload.Write<RESTPostAPIGuildChannelJSONBody> & { type?: Type };

  /** Where to move a channel. */
  export interface ChannelMove {
    /** The channel to move */
    channel: Channel.Resolvable;
    /** Where it sorts */
    position?: number;
    /** A category to put it in, or null to take it out of one */
    parent?: Channel.Resolvable | null;
    /** Copy the new category's permission overwrites when moving to it */
    syncPermissions?: boolean;
  }

  /** Where to move a role. */
  export interface RoleMove {
    /** The role to move */
    role: Role.Resolvable;
    /** Where it sorts */
    position: number;
  }

  /** Which audit log entries to get. */
  export interface AuditLogOptions {
    /** Only what this user did */
    user?: User.Resolvable;
    /** Only this kind of action */
    type?: AuditLogEvent;
    /** Only entries before this entry id */
    before?: Snowflake;
    /** Only entries after this entry id */
    after?: Snowflake;
    /** From 1 to 100, 50 if not given */
    limit?: number;
  }

  /** Which messages to search for. */
  export type SearchOptions = Payload.Read<
    Omit<
      RESTGetAPIGuildMessagesSearchQuery,
      'channel_id' | 'author_id' | 'mentions' | 'max_id' | 'min_id'
    >
  > & {
    /** Only in these channels */
    channels?: readonly Channel.Resolvable[];
    /** Only from these users */
    authors?: readonly User.Resolvable[];
    /** Only those that mention these users */
    mentions?: readonly User.Resolvable[];
    /** Only messages before this message id */
    before?: Snowflake;
    /** Only messages after this message id */
    after?: Snowflake;
  };

  /** What can be changed about a guild's widget. */
  export type WidgetOptions = Payload.Body<RESTPatchAPIGuildWidgetSettingsJSONBody>;

  /** What to stop, and until when. */
  export interface IncidentActionsOptions {
    /** When people can join by invite again, or null for now */
    invitesDisabledUntil?: Date | null;
    /** When members who are not friends can message each other again, or null for now */
    dmsDisabledUntil?: Date | null;
  }

  /** What to change about the client's voice state. */
  export interface VoiceStateOptions {
    /** The stage channel the client is in */
    channel?: Channel.Resolvable;
    /** Whether to be in the audience */
    suppressed?: boolean;
    /** Null takes a request back */
    requestToSpeakAt?: Date | null;
  }

  /** Who to prune. */
  export interface PruneOptions {
    /** From 1 to 30, 7 if not given */
    days?: number;
    /** Also include members with these roles */
    roles?: readonly Role.Resolvable[];
  }

  /** Which bans to get. */
  export type BansOptions = RESTGetAPIGuildBansQuery;

  /** What to do when banning, such as deleting recent messages. */
  export type BanOptions = Payload.Body<Pick<RESTPutAPIGuildBanJSONBody, 'delete_message_seconds'>>;
}

/** A guild, known as a server in the Discord app. */
export class Guild extends PartialGuild<Guild.Data> {
  readonly members = new GuildMemberManager(this);
  readonly roles = new RoleManager(this);
  readonly voiceStates = new VoiceStateManager(this);

  get ownerId() {
    return this['~data'].owner_id;
  }

  /** Undefined unless invites are stopped now. */
  get invitesDisabledUntil() {
    const until = this['~data'].incidents_data?.invites_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  /** Undefined unless direct messages between members are stopped now. */
  get dmsDisabledUntil() {
    const until = this['~data'].incidents_data?.dms_disabled_until;
    return until && Date.parse(until) > Date.now() ? new Date(until) : undefined;
  }

  /** As of when Discord last sent them, which the gateway keeps up to date. */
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

  // At least these, and only from Discord if one is not known. Any that were deleted are left out
  async '~fetchRoles'(ids: readonly Snowflake[]): Promise<ReadonlyCollection<Snowflake, Role>> {
    const isCached = this.client.guilds.cache.get(this.id) === this;
    // Once cached, the roles it came with are not kept up to date, but those in its manager are
    const known = isCached
      ? this.roles.cache
      : new Collection(
          this['~data'].roles.map((data) => [data.id, new Role(this.client, data, this)]),
        );

    return ids.every((id) => known.has(id)) ? known : this.roles.fetch();
  }

  /** Fetch the user who owns the guild. */
  async fetchOwner() {
    return this.client.users.fetch(this.ownerId);
  }

  override async createRole(options: Role.Options = {}, reason?: string) {
    const data = await this.client.api.guilds //
      .createRole(this.id, Role['~body'](options), { reason });
    return this.roles['~add'](data);
  }
}
