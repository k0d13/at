import { waitUntil } from '@vercel/functions';
import { app } from '../app.ts';

export async function GET(request: Request) {
  const { CRON_SECRET } = process.env;
  const isVercel = request.headers.get('authorization') === `Bearer ${CRON_SECRET}`;
  if (!CRON_SECRET || !isVercel) return new Response(null, { status: 401 });

  await app.tick({ waitUntil });
  return new Response();
}
