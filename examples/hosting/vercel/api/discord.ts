import { waitUntil } from '@vercel/functions';
import { app } from '../app.ts';

export const POST = (request: Request) => app.handle(request, { waitUntil });
