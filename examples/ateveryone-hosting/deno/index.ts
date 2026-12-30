import { app } from './app.ts';

// There is no gateway, so this is only for the schedule
await app.connect();

export default { fetch: (request: Request) => app.handle(request) };
