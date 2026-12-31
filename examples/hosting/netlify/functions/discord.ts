import type { Plugin } from 'atsomeone';
import { app } from '../app.ts';

export default (request: Request, context: Plugin.RequestContext) => app.handle(request, context);

export const config = { path: '/discord' };
