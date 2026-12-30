import { createServer } from 'node:http';
import { toNodeHandler } from 'ateveryone/node';
import { app } from './app.ts';

createServer(toNodeHandler(app)).listen(3000);
// There is no gateway, so this is only for the schedule
await app.connect();
