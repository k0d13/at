import { notFound } from 'next/navigation';
import { siteUrl } from '@/lib/site';
import { getLLMText, source } from '@/lib/source';

export const revalidate = false;

export async function GET(_req: Request, { params }: RouteContext<'/llms.mdx/[...slug]'>) {
  const { slug } = await params;
  const page = source.getPage(slug);
  if (!page) notFound();

  return new Response(await getLLMText(page), {
    headers: {
      'content-type': 'text/markdown; charset=utf-8',
      // The page itself is the one to show in search results
      link: `<${new URL(page.url, siteUrl)}>; rel="canonical"`,
    },
  });
}

export function generateStaticParams() {
  return source.generateParams();
}
