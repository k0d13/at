import { names } from '@/lib/frameworks';
import { getLLMText, getPages } from '@/lib/source';

export const revalidate = false;

export async function GET() {
  const scan = names.flatMap(getPages).map(getLLMText);
  const scanned = await Promise.all(scan);

  return new Response(scanned.join('\n\n'));
}
