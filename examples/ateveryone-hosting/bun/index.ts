import { app } from './app.ts';

// The HTTP server handles requests. Connect to start the scheduler
await app.connect();

export default { fetch: (request: Request) => app.handle(request) };
