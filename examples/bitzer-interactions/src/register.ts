import { Client } from 'bitzer';
import { colourCommand } from './colour.ts';

const client = new Client({ env: { token: process.env.DISCORD_TOKEN } });
const application = await client.fetchApplication();
await application.commands.set([colourCommand]);
console.log(`Registered /colour for ${application.name}`);
