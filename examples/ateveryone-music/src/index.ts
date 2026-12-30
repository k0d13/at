import { Gateway } from '@atsomeone/gateway';
import { Voice } from '@atsomeone/gateway/voice';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { ActivityType, GatewayIntentBits } from 'discord-api-types/v10';
import { KeepWidgetLast } from './keep-widget-last.ts';
import { LeaveWhenAlone } from './leave-when-alone.ts';
import { Play } from './play.ts';
import { ShowQueue } from './queue-list.ts';
import { Skip } from './skip.ts';
import { Stop } from './stop.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [
    new Gateway({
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
client.on(Gateway.Events.Error, console.error);

const app = new App({
  client,
  commands: [Play, ShowQueue, Skip, Stop],
  events: [KeepWidgetLast, LeaveWhenAlone],
});
await app.register();
await app.connect();
console.log('Ready. Join a voice channel and use /play in its chat.');
