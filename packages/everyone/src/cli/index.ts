#!/usr/bin/env node

import { program } from '@commander-js/extra-typings';
import { version } from '../../package.json';
import { deploy } from './deploy.js';

program
  .name('ateveryone')
  .description('Manage Discord command registration for @everyone apps')
  .version(version, '-v, --version', 'Show the version')
  .helpOption('-h, --help', 'Show help')
  .helpCommand('help [command]', 'Show help for a command')
  .addCommand(deploy);
await program.parseAsync();
