import type { Plugin } from 'atsomeone';
import { app } from '../app.ts';

export default (_request: Request, context: Plugin.RequestContext) => app.tick(context);

export const config = { schedule: '* * * * *' };
