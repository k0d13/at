import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { styleText } from 'node:util';
import { Command } from '@commander-js/extra-typings';
import { Payload } from 'atsomeone';
import { ApplicationCommandType, ApplicationIntegrationType } from 'discord-api-types/v10';
import { AppFile } from './app-file.js';
import { Registration } from './registration.js';
import { WranglerConfig } from './wrangler-config.js';

export const deploy = new Command('deploy')
  .description('Register the commands and linked role of an app, replacing the ones already there')
  .argument('[file]', 'the file that has the app as its default export', 'src/app.ts')
  .option('-g, --guild <id>', 'only register commands, in one server, such as for testing')
  .option('-e, --env-file <file>', 'where to read environment variables from', '.env')
  .option('-d, --dry-run', 'show what would change, without changing it', false)
  .action(async (file, { guild, envFile, dryRun }, command) => {
    if (existsSync(envFile)) {
      loadEnvFile(envFile);
    } else if (command.getOptionValueSource('envFile') === 'cli') {
      command.error(`There is no file at ${envFile}`);
    }

    if (!existsSync(file)) command.error(`There is no file at ${file}, so say where the app is`);

    const app = await new AppFile(file).load();
    if (!app) return command.error(`${file} needs to have an app as its default export`);

    try {
      const application = await app.fetchApplication();
      const manager = guild ? application.commandsIn(guild) : application.commands;

      // A slash command and a right click one can share a name
      const label = ({
        type = ApplicationCommandType.ChatInput,
        name,
      }: {
        type?: ApplicationCommandType;
        name: string;
      }) => {
        if (type === ApplicationCommandType.ChatInput) return `/${name}`;
        return `${name} (${ApplicationCommandType[type].toLowerCase()})`;
      };

      const { commands, linkedRole } = await app.describe();
      // Discord only takes a linked role everywhere
      const hasLinkedRole = linkedRole !== undefined && !guild;
      const requirement = ({ name }: { name: string }) => `${name} (linked role)`;

      // What Discord uses for a command that does not say
      const installs = application['~data'].integration_types_config;
      const integration_types = installs
        ? Object.keys(installs).map(Number)
        : [ApplicationIntegrationType.GuildInstall];
      // These do nothing on a command in one server
      const ignored = guild && { contexts: undefined, integration_types: undefined };

      const after = new Map<string, object>();
      for (const command of commands) {
        const types = command.integration_types ?? integration_types;
        after.set(label(command), { ...command, integration_types: types, ...ignored });
      }

      const before = new Map<string, object>();
      for (const command of (await manager.fetch()).values()) {
        // Setting commands leaves this one alone
        if (command.type === ApplicationCommandType.PrimaryEntryPoint) continue;
        before.set(label(command), { ...command['~data'], ...ignored });
      }

      if (hasLinkedRole) {
        for (const item of linkedRole) after.set(requirement(item), item);
        for (const item of await application.fetchRoleConnectionMetadata())
          before.set(requirement(item), Payload.write<object>(item));
      }

      console.log(`${application.name}, ${guild ? `in server ${guild}` : 'in every server'}`);
      for (const name of new Set([...after.keys(), ...before.keys()])) {
        const ours = after.get(name);
        const theirs = before.get(name);
        if (!theirs) console.log(styleText('green', `  + ${name}`));
        else if (!ours) console.log(styleText('red', `  - ${name}`));
        else if (!Registration.isSame(ours, theirs))
          console.log(styleText('yellow', `  ~ ${name}`));
        else console.log(`    ${name}`);
      }

      if (dryRun) {
        console.log('Nothing was changed, as this was a dry run');
      } else {
        await app.register(guild);
        const count = `${commands.length} command${commands.length === 1 ? '' : 's'}`;
        console.log(`Registered ${count}${hasLinkedRole ? ' and a linked role' : ''}`);
      }

      const config = new WranglerConfig();
      for (const schedule of config.missing(app['~schedules'] ?? []))
        console.log(styleText('yellow', `Add "${schedule}" to the crons in ${config.path}`));
    } catch (error) {
      command.error(error instanceof Error ? error.message : String(error));
    }
  });
