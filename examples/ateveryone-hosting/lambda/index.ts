import { toLambdaHandler } from 'ateveryone/lambda';
import { app } from './app.ts';

/** Handles Discord requests through a Lambda function URL. */
export const handler = toLambdaHandler(app);

/** Runs scheduled tasks when EventBridge invokes this function every minute. */
export const tick = () => app.tick();
