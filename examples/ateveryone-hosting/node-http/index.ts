import { createServer } from 'node:http';
import { toNodeHandler } from 'ateveryone/node';
import { app } from './app.ts';

createServer(toNodeHandler(app)).listen(3000);
// This is only to start the schedule
await app.connect();
