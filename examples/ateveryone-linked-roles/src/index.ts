import { Interactions } from '@atsomeone/http/interactions';
import { OAuth2 } from '@atsomeone/http/oauth2';
import { App } from 'ateveryone';
import { Client } from 'atsomeone';
import { OAuth2Scopes } from 'discord-api-types/v10';
import { Bake } from './bake.ts';
import { Baker, Link } from './baker.ts';

export default new App({
  client: () =>
    new Client({
      env: {
        token: process.env.DISCORD_TOKEN,
        publicKey: process.env.DISCORD_PUBLIC_KEY,
        clientId: process.env.DISCORD_CLIENT_ID,
        clientSecret: process.env.DISCORD_CLIENT_SECRET,
      },
      plugins: [new Interactions(), new OAuth2({ scopes: [OAuth2Scopes.RoleConnectionsWrite] })],
    }),
  commands: [Bake],
  events: [Link],
  linkedRole: Baker,
});
