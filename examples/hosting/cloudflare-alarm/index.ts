import type { Plugin } from 'atsomeone';
import { app } from './app.ts';

export { Runs } from './runs.ts';

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
  // Set the first alarm from the schedule. Each alarm schedules the next one
  scheduled: (_controller: unknown, _env: unknown, context: Plugin.RequestContext) =>
    app.tick(context),
};
