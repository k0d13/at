import {
  type DiscordGatewayAdapterCreator,
  type DiscordGatewayAdapterLibraryMethods,
  entersState,
  joinVoiceChannel,
  type VoiceConnection,
  VoiceConnectionStatus,
} from '@discordjs/voice';
import { type Client, GuildVoicedChannel, PartialGuild, Plugin } from 'atsomeone';
import {
  type ChannelType,
  GatewayDispatchEvents,
  GatewayIntentBits,
  type GatewayVoiceServerUpdateDispatchData,
  type GatewayVoiceStateUpdateDispatchData,
  type Snowflake,
} from 'discord-api-types/v10';
import { Gateway } from '#/gateway.js';

declare module 'atsomeone' {
  interface GuildVoicedChannel<
    Type extends ChannelType.GuildVoice | ChannelType.GuildStageVoice | undefined,
  > {
    /**
     * Join the channel, or move to it from another in the same guild. Added by the `Voice` plugin.
     *
     * If the bot is disconnected by someone, its connection is destroyed.
     *
     * @throws If it could not join within 20 seconds, such as without permission to, or if the
     * client has no `Voice`
     */
    join(options?: Voice.JoinOptions): Promise<VoiceConnection>;
  }

  interface PartialGuild {
    /**
     * The client's connection to voice here, if there is one. Added by the `Voice` plugin.
     *
     * To leave, call `destroy()` on it.
     *
     * @throws If the client has no `Voice`
     */
    readonly voiceConnection: VoiceConnection | undefined;
  }
}

export namespace Voice {
  /** How to join a channel. */
  export interface JoinOptions {
    /** Whether to join muted */
    muted?: boolean;
    /** Whether to join deafened, which it does unless told not to. It hears nobody while it is */
    deafened?: boolean;
  }
}

/**
 * Goes beside a `Gateway`, and adds `join` to voice channels, and `voiceConnection` to guilds.
 *
 * What those give is a connection from `@discordjs/voice`, which has all there is for audio.
 *
 * @example
 * ```ts
 * const client = new Client({
 *   env: { token: process.env.DISCORD_TOKEN },
 *   plugins: [new Gateway({ intents: GatewayIntentBits.GuildVoiceStates }), new Voice()],
 * });
 *
 * const connection = await channel.join();
 * const player = createAudioPlayer();
 * connection.subscribe(player);
 * player.play(createAudioResource('song.ogg', { inputType: StreamType.OggOpus }));
 * ```
 */
export class Voice extends Plugin {
  readonly #connections = new Map<Snowflake, VoiceConnection>();
  readonly #adapters = new Map<Snowflake, DiscordGatewayAdapterLibraryMethods>();
  #client?: Client<readonly Plugin[]>;
  #gateway?: Gateway;
  #userId?: Snowflake;

  /**
   * Start listening to the client's gateway.
   *
   * @throws If the client has no `Gateway`, or that does not have the `GuildVoiceStates` intent
   */
  setup(client: Client<readonly Plugin[]>) {
    const gateway = client.plugins.find((plugin) => plugin instanceof Gateway);
    if (!gateway) throw new Error('Voice needs the Gateway plugin on the same client');
    if (!(gateway['~intents'] & GatewayIntentBits.GuildVoiceStates))
      throw new Error('Voice needs the gateway to have the GuildVoiceStates intent');

    this.#client = client;
    this.#gateway = gateway;
    gateway['~forward'](async (event, data) => this.#receive(event, data));

    // Every client shares the class, so it looks for the plugin of its own
    GuildVoicedChannel.prototype.join = async function (options) {
      return this.client.plugin(Voice)['~join'](this, options);
    };
    Object.defineProperty(PartialGuild.prototype, 'voiceConnection', {
      configurable: true,
      get(this: PartialGuild) {
        return this.client.plugin(Voice)['~connectionIn'](this.id);
      },
    });
  }

  async '~join'(channel: GuildVoicedChannel<any>, options: Voice.JoinOptions = {}) {
    if (!this.#client) throw new Error('Add Voice to a client before joining a channel');
    const { guildId } = channel;
    if (!guildId) throw new Error('Only channels in a guild can be joined');

    this.#userId ??= (await this.#client.fetchMe()).id;
    const connection = joinVoiceChannel({
      guildId,
      channelId: channel.id,
      // Two clients in one process can be in the same guild
      group: this.#userId,
      selfMute: options.muted ?? false,
      selfDeaf: options.deafened ?? true,
      adapterCreator: this.#adapt(guildId),
    });

    if (this.#connections.get(guildId) !== connection) {
      this.#connections.set(guildId, connection);
      connection.on('error', (error) => void this.#gateway?.['~fail'](error));
      connection.on(VoiceConnectionStatus.Disconnected, () => void this.#recover(connection));
    }

    try {
      return await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
    } catch (cause) {
      // Discord says nothing when it refuses, so it is still waiting for the first answer
      const isRefused = connection.state.status === VoiceConnectionStatus.Signalling;
      this.#destroy(connection);
      throw new Error(
        isRefused
          ? `Discord did not let the bot into the voice channel ${channel.id}, check that it can view and connect to it`
          : `Could not connect to the voice channel ${channel.id}`,
        { cause },
      );
    }
  }

  '~connectionIn'(guildId: Snowflake) {
    return this.#connections.get(guildId);
  }

  #adapt(guildId: Snowflake): DiscordGatewayAdapterCreator {
    return (methods) => {
      this.#adapters.set(guildId, methods);
      return {
        sendPayload: (payload) => this.#gateway?.['~send'](guildId, payload) ?? false,
        destroy: () => {
          this.#adapters.delete(guildId);
          this.#connections.delete(guildId);
        },
      };
    };
  }

  #receive(event: string, data: unknown) {
    if (event === GatewayDispatchEvents.VoiceServerUpdate) {
      const server = data as GatewayVoiceServerUpdateDispatchData;
      this.#adapters.get(server.guild_id)?.onVoiceServerUpdate(server);
    }

    if (event === GatewayDispatchEvents.VoiceStateUpdate) {
      const state = data as GatewayVoiceStateUpdateDispatchData;
      if (state.guild_id && state.user_id === this.#userId)
        this.#adapters.get(state.guild_id)?.onVoiceStateUpdate(state);
    }
  }

  // Being moved looks the same as being disconnected, until it starts to connect again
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

  // It throws if it already is
  #destroy(connection: VoiceConnection) {
    if (connection.state.status !== VoiceConnectionStatus.Destroyed) connection.destroy();
  }
}
