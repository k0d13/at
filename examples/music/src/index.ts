import { Gateway } from '@atsomeone/gateway';
import { Voice } from '@atsomeone/gateway/voice';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { ActivityType, GatewayIntentBits } from 'discord-api-types/v10';
import { Play } from './commands/play.ts';
import { ShowQueue } from './commands/queue-list.ts';
import { Skip } from './commands/skip.ts';
import { Stop } from './commands/stop.ts';
import { KeepWidgetLast } from './events/keep-widget-last.ts';
import { LeaveWhenAlone } from './events/leave-when-alone.ts';

const client = new Client({
  token: process.env.DISCORD_TOKEN,
  plugins: [
    new Gateway({
      token: process.env.DISCORD_TOKEN,
      intents:
        GatewayIntentBits.Guilds |
        GatewayIntentBits.GuildMessages |
        GatewayIntentBits.GuildVoiceStates,
      presence: { activity: { type: ActivityType.Listening, name: '/play' } },
    }),
    new Voice(),
  ],
  // Cache voice states to check which channel each user has joined
  cache: { guilds: Infinity, voiceStates: Infinity },
});
client.on(Client.Events.Error, console.error);

const app = new App({
  client,
  commands: [Play, ShowQueue, Skip, Stop],
  events: [KeepWidgetLast, LeaveWhenAlone],
});
await app.register();
await app.connect();
console.log('Ready. Join a voice channel and use /play in its chat.');
