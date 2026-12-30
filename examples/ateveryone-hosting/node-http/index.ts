import { createServer } from 'node:http';
import { toNodeHandler } from 'ateveryone/node';
import { app } from './app.ts';

createServer(toNodeHandler(app)).listen(3000);
// The HTTP server handles requests. Connect to start the scheduler
await app.connect();
