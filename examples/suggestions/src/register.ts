import { Client } from 'atsomeone';
import { suggestCommand } from './suggest.ts';

const client = new Client({ token: process.env.DISCORD_TOKEN });
const application = await client.fetchApplication();
await application.commands.set([suggestCommand]);
console.log(`Registered /suggest for ${application.name}.`);
