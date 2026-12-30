import { app } from './app.ts';

// This is only to start the schedule
await app.connect();

export default { fetch: (request: Request) => app.handle(request) };
