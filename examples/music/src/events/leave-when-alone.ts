import { Gateway } from '@atsomeone/gateway';
import { Event } from 'ateveryone';
import { queues } from '../queue.ts';

export class LeaveWhenAlone extends Event<Gateway> {
  readonly name = Gateway.Events.VoiceStateUpdate;

  run(...[state]: Event.Args<LeaveWhenAlone>) {
    const { guild } = state;
    const queue = queues.get(guild.id);
    if (!queue || !guild.complete() || !guild.voiceConnection) return;

    // Voice connections are grouped by bot ID
    const botId = guild.voiceConnection.joinConfig.group;
    const isMoved = state.id === botId && state.channel?.id !== queue.channel.id;
    const isHeard = guild.voiceStates.cache.some(
      ({ id, channel }) => id !== botId && channel?.id === queue.channel.id,
    );
    if (isMoved || !isHeard) queue.stop();
  }
}
