#!/usr/bin/env node

import { program } from '@commander-js/extra-typings';
import { deploy } from './deploy.js';

program.name('maclary').description('Command line for Maclary apps').addCommand(deploy);
await program.parseAsync();
