import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { styleText } from 'node:util';
import { Command } from '@commander-js/extra-typings';
import { Payload } from 'atsomeone';
import { ApplicationCommandType, ApplicationIntegrationType } from 'discord-api-types/v10';
import { AppFile } from './app-file.js';
import { Registration } from './registration.js';

export const deploy = new Command('deploy')
  .summary('Replace registered Discord commands')
  .description(
    'Replace global commands by default. Commands missing from the app are removed.\n' +
      'Global deployments also update linked role requirements if configured.',
  )
  .argument('[file]', 'File with a named "app" export', 'src/app.ts')
  .option('-g, --guild <id>', 'Replace commands only in the specified server')
  .option('-e, --env-file <file>', 'Load environment variables', '.env')
  .option('-d, --dry-run', 'Preview changes without applying them', false)
  .helpOption('-h, --help', 'Show help')
  .action(async (file, { guild, envFile, dryRun }, command) => {
    if (existsSync(envFile)) {
      loadEnvFile(envFile);
    } else if (command.getOptionValueSource('envFile') === 'cli') {
      command.error(`Environment file "${envFile}" was not found`);
    }

    if (!existsSync(file))
      command.error(`App file "${file}" was not found. Pass the app file path to deploy`);

    const app = await AppFile.load(file);
    if (!app) return command.error(`"${file}" must export an App instance named "app"`);

    try {
      const application = await app.fetchApplication();
      const manager = guild ? application.commandsIn(guild) : application.commands;

      // Include the type because slash and context menu commands can share a name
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
      // Linked role metadata applies to the entire application
      const hasLinkedRole = linkedRole !== undefined && !guild;
      const requirement = ({ name }: { name: string }) => `${name} (linked role requirement)`;

      // Commands inherit the application's installation types by default
      const installs = application['~data'].integration_types_config;
      const integration_types = installs
        ? Object.keys(installs).map(Number)
        : [ApplicationIntegrationType.GuildInstall];
      // Discord ignores contexts and installation types for guild commands
      const ignored = guild && { contexts: undefined, integration_types: undefined };

      const after = new Map<string, object>();
      for (const command of commands) {
        const types = command.integration_types ?? integration_types;
        after.set(label(command), { ...command, integration_types: types, ...ignored });
      }

      const before = new Map<string, object>();
      for (const command of (await manager.fetch()).values()) {
        // Bulk registration preserves the primary entry point
        if (command.type === ApplicationCommandType.PrimaryEntryPoint) continue;
        before.set(label(command), { ...command['~data'], ...ignored });
      }

      if (hasLinkedRole) {
        for (const item of linkedRole) after.set(requirement(item), item);
        for (const item of await application.fetchRoleConnectionMetadata())
          before.set(requirement(item), Payload.write<object>(item));
      }

      const scope = guild ? `server ${guild}` : 'global';
      console.log(`${application.name} (${scope}${dryRun ? ', dry run' : ''})`);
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
        console.log('No changes applied.');
      } else {
        await app.register(guild);
        const count = `${commands.length} command${commands.length === 1 ? '' : 's'}`;
        const requirements = hasLinkedRole
          ? ` and ${linkedRole.length} linked role requirement${linkedRole.length === 1 ? '' : 's'}`
          : '';
        console.log(`Registered ${count}${requirements}.`);
      }
    } catch (error) {
      command.error(error instanceof Error ? error.message : String(error));
    }
  });
