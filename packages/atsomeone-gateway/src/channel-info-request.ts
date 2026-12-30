import { Collection } from '@discordjs/collection';
import type { GuildVoiceChannel, PartialGuild } from 'atsomeone';
import {
  GatewayDispatchEvents,
  GatewayOpcodes,
  GatewayRequestChannelInfoField,
  type Snowflake,
} from 'discord-api-types/v10';
import { GatewayRequest } from './gateway-request.js';

/** Requests the status and start time of active voice channels, which HTTP does not provide. */
export class ChannelInfoRequest extends GatewayRequest {
  async fetch(guild: PartialGuild) {
    const fields = Object.values(GatewayRequestChannelInfoField);
    const d = { guild_id: guild.id, fields };
    const channels = new Collection<Snowflake, GuildVoiceChannel>();

    await this.ask(guild.id, { op: GatewayOpcodes.RequestChannelInfo, d }, (payload, args) => {
      if (payload.t !== GatewayDispatchEvents.ChannelInfo || payload.d.guild_id !== guild.id)
        return undefined;

      for (const channel of args[1] as GuildVoiceChannel[]) channels.set(channel.id, channel);
      return true;
    });

    return channels;
  }
}
