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
    const isMoved = state.id === botId && state.channelId !== queue.channel.id;
    const isHeard = queue.channel.voiceStates.some(({ id }) => id !== botId);
    if (isMoved || !isHeard) queue.stop();
  }
}
