import { Gateway } from '@atsomeone/gateway';
import { Voice } from '@atsomeone/gateway/voice';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { ActivityType, GatewayIntentBits } from 'discord-api-types/v10';
import { Play } from './play.ts';
import { Stop } from './stop.ts';

const client = new Client({
  env: { token: process.env.DISCORD_TOKEN },
  plugins: [
    new Gateway({
      intents: GatewayIntentBits.Guilds | GatewayIntentBits.GuildVoiceStates,
      presence: { activity: { type: ActivityType.Listening, name: '/play' } },
    }),
    new Voice(),
  ],
  // Kept to know which channel someone is in
  cache: { guilds: Infinity, voiceStates: Infinity },
});
client.on(Gateway.Events.Error, console.error);

const app = new App({ client, commands: [Play, Stop] });
await app.register();
await app.start();
console.log('Ready, join a voice channel and try /play');
