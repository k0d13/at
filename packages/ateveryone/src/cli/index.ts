#!/usr/bin/env node

import { program } from '@commander-js/extra-typings';
import { deploy } from './deploy.js';

program.name('ateveryone').description('Command line for @everyone apps').addCommand(deploy);
await program.parseAsync();
