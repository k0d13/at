import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import { loadEnvFile } from 'node:process';
import { pathToFileURL } from 'node:url';
import { styleText } from 'node:util';
import { Command } from '@commander-js/extra-typings';
import { ApplicationCommandType } from 'discord-api-types/v10';
import type { App } from '#/app/app.js';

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

    // These only exist inside Workers, so an app that imports one would not load. Nothing in it is
    // run here, so it only needs the names to be there, and env for the token
    const exports = ['DurableObject', 'RpcStub', 'RpcTarget', 'WorkerEntrypoint'];
    const standIn = [
      'export const { env } = process;',
      ...[...exports, 'WorkflowEntrypoint'].map((name) => `export class ${name} {}`),
      'export const connect = undefined, exports = {}, waitUntil = undefined;',
    ].join('');
    registerHooks({
      resolve: (specifier, context, next) =>
        specifier.startsWith('cloudflare:')
          ? { url: `data:text/javascript,${encodeURIComponent(standIn)}`, shortCircuit: true }
          : next(specifier, context),
    });

    const module: { default?: App } = await import(pathToFileURL(resolve(file)).href);
    const app = module.default;

    // Not instanceof, as the app can come from another copy of ateveryone
    if (!app?.describe || !app.fetchApplication) {
      return command.error(`${file} needs to have an app as its default export`);
    }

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

      const after = commands.map(label);
      const before = (await manager.fetch())
        // Setting commands leaves this one alone
        .filter((command) => command.type !== ApplicationCommandType.PrimaryEntryPoint)
        .map(label);

      if (hasLinkedRole) {
        after.push(...linkedRole.map(requirement));
        before.push(...(await application.fetchRoleConnectionMetadata()).map(requirement));
      }

      console.log(`${application.name}, ${guild ? `in server ${guild}` : 'in every server'}`);
      for (const name of after) {
        const isNew = !before.includes(name);
        console.log(isNew ? styleText('green', `  + ${name}`) : `    ${name}`);
      }
      for (const name of before) {
        const isGone = !after.includes(name);
        if (isGone) console.log(styleText('red', `  - ${name}`));
      }

      if (dryRun) return console.log('Nothing was changed, as this was a dry run');

      await app.register(guild);
      const count = `${commands.length} command${commands.length === 1 ? '' : 's'}`;
      console.log(`Registered ${count}${hasLinkedRole ? ' and a linked role' : ''}`);
    } catch (error) {
      command.error(error instanceof Error ? error.message : String(error));
    }
  });
