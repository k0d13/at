import {
  type DiscordGatewayAdapterCreator,
  type DiscordGatewayAdapterLibraryMethods,
  entersState,
  joinVoiceChannel,
  type VoiceConnection,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import {
  Client,
  DetachedPluginError,
  GuildVoicedChannel,
  MissingGuildError,
  MissingPluginError,
  PartialGuild,
  Plugin,
} from 'atsomeone';
import {
  type ChannelType,
  GatewayDispatchEvents,
  type GatewayDispatchPayload,
  GatewayIntentBits,
  GatewayOpcodes,
  type Snowflake,
} from 'discord-api-types/v10';
import { MissingIntentError } from '#/errors/missing-intent-error.js';
import { VoiceJoinError } from '#/errors/voice-join-error.js';
import { Gateway } from '#/gateway/gateway.js';

declare module 'atsomeone' {
  interface GuildVoicedChannel<
    Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice | undefined,
  > {
    /**
     * Joins this channel or moves the bot from another channel in the same guild. The `Voice`
     * plugin destroys the connection if the bot is disconnected externally.
     *
     * @throws If the connection is unavailable after 20 seconds or the client lacks `Voice`.
     */
    join(options?: Voice.JoinOptions): Promise<VoiceConnection>;
  }

  interface PartialGuild {
    /**
     * Current voice connection in this guild, if any. Call `destroy()` to disconnect.
     *
     * @throws If the client lacks the `Voice` plugin.
     */
    readonly voiceConnection: VoiceConnection | undefined;
  }
}

export namespace Voice {
  /** Options for joining a voice channel. */
  export interface JoinOptions {
    /** Whether to join with the microphone muted. */
    muted?: boolean;
    /** Whether to join deafened. Defaults to `true`, which disables incoming audio. */
    deafened?: boolean;
  }
}

/**
 * Adds `join` to voice channels and `voiceConnection` to guilds. Requires `Gateway` and uses
 * `@discordjs/voice` for audio connections.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   token: process.env.DISCORD_TOKEN,
 *   plugins: [
 *     new Gateway({
 *       token: process.env.DISCORD_TOKEN,
 *       intents: GatewayIntentBits.GuildVoiceStates,
 *     }),
 *     new Voice(),
 *   ],
 * });
 *
 * const connection = await channel.join();
 * const player = createAudioPlayer();
 * connection.subscribe(player);
 * player.play(createAudioResource('song.ogg', { inputType: StreamType.OggOpus }));
 * ```
 */
export class Voice extends Plugin {
  static {
    Plugin.extend(GuildVoicedChannel, {
      async join(options) {
        return this.client.plugin(Voice).#join(this, options);
      },
    });

    Plugin.extend(PartialGuild, {
      get voiceConnection() {
        return this.client.plugin(Voice).#connections.get(this.id);
      },
    });
  }

  readonly #connections = new Map<Snowflake, VoiceConnection>();
  readonly #adapters = new Map<Snowflake, DiscordGatewayAdapterLibraryMethods>();
  #client?: Client<[Gateway, Voice]>;
  #gateway?: Gateway;

  /**
   * Starts listening for gateway voice events.
   *
   * @throws If `Gateway` is missing or the `GuildVoiceStates` intent is disabled.
   */
  setup(client: Client<[Gateway, Voice]>) {
    const gateway = client.plugins.find((plugin) => plugin instanceof Gateway);
    if (!gateway)
      throw new MissingPluginError({
        feature: 'Voice',
        plugin: 'Gateway',
        installed: client.plugins.map((plugin) => plugin.constructor.name),
      });
    if (!(gateway['~intents'] & GatewayIntentBits.GuildVoiceStates))
      throw new MissingIntentError({
        feature: 'Voice',
        intent: 'GuildVoiceStates',
        intents: gateway['~intents'],
      });

    this.#client = client;
    this.#gateway = gateway;
    client.on(Gateway.Events.Raw, (payload) => this.#receive(payload));
  }

  async #join(channel: GuildVoicedChannel<any>, options: Voice.JoinOptions = {}) {
    const client = this.#client;
    if (!client) throw new DetachedPluginError({ plugin: 'Voice' });
    const { guildId } = channel;
    if (!guildId)
      throw new MissingGuildError({
        feature: 'Joining a voice channel',
        id: channel.id,
      });

    // After a restart, Discord may still have the bot in the channel and not answer a second join
    if (!this.#connections.has(guildId))
      this.#gateway?.['~shardOf'](guildId)?.send({
        op: GatewayOpcodes.VoiceStateUpdate,
        d: { guild_id: guildId, channel_id: null, self_mute: false, self_deaf: false },
      });

    const connection = joinVoiceChannel({
      guildId,
      channelId: channel.id,
      // Separate voice connections when multiple clients share a guild
      group: client.user.id,
      selfMute: options.muted ?? false,
      selfDeaf: options.deafened ?? true,
      adapterCreator: this.#adapt(guildId),
    });

    if (this.#connections.get(guildId) !== connection) {
      this.#connections.set(guildId, connection);
      connection.on('error', (error) => void client.emit(Client.Events.Error, error));
      connection.on(VoiceConnectionStatus.Disconnected, () => void this.#recover(connection));
    }

    try {
      return await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    } catch (cause) {
      // Discord sends no refusal event, so a rejected join stays in Signalling
      const state = connection.state.status;
      this.#destroy(connection);
      throw new VoiceJoinError(
        {
          guildId,
          channelId: channel.id,
          state,
          isRefused: state === VoiceConnectionStatus.Signalling,
        },
        { cause },
      );
    }
  }

  #adapt(guildId: Snowflake): DiscordGatewayAdapterCreator {
    return (methods) => {
      this.#adapters.set(guildId, methods);
      return {
        sendPayload: (payload) => this.#gateway?.['~shardOf'](guildId)?.send(payload) ?? false,
        destroy: () => {
          this.#adapters.delete(guildId);
          this.#connections.delete(guildId);
        },
      };
    };
  }

  #receive(payload: GatewayDispatchPayload) {
    if (payload.t === GatewayDispatchEvents.VoiceServerUpdate)
      this.#adapters.get(payload.d.guild_id)?.onVoiceServerUpdate(payload.d);

    if (payload.t === GatewayDispatchEvents.VoiceStateUpdate) {
      const state = payload.d;
      if (state.guild_id && state.user_id === this.#client?.user.id)
        this.#adapters.get(state.guild_id)?.onVoiceStateUpdate(state);
    }
  }

  // A move initially looks like a disconnect. Allow time for reconnection
  async #recover(connection: VoiceConnection) {
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
      ]);
    } catch {
      this.#destroy(connection);
    }
  }

  // Destroying a connection twice throws
  #destroy(connection: VoiceConnection) {
    if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
  }
}
