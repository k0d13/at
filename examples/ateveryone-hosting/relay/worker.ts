import type { Plugin } from 'atsomeone';
import { app } from './app.ts';

export default {
  fetch: (request: Request, _env: unknown, context: Plugin.RequestContext) =>
    app.handle(request, context),
  scheduled: (_controller: unknown, _env: unknown, context: Plugin.RequestContext) =>
    app.tick(context),
};
