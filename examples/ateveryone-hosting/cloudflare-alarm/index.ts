import type { Plugin } from 'atsomeone';
import { app } from './app.ts';

export { Runs } from './runs.ts';

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
  // Only looks at the schedules, for the first alarm to be set. The rest is up to the alarm
  scheduled: (_controller: unknown, _env: unknown, context: Plugin.RequestContext) =>
    app.tick(context),
};
