import { toLambdaHandler } from 'ateveryone/lambda';
import { app } from './app.ts';

/** For the function with a URL. */
export const handler = toLambdaHandler(app);

/** For a second function, which EventBridge calls every minute. */
export const tick = () => app.tick();
