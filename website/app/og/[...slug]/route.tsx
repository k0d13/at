import { generate as DefaultImage } from 'fumadocs-ui/og/takumi';
import { notFound } from 'next/navigation';
import { ImageResponse } from 'takumi-js/response';
import { Icon } from '@/components/logo';
import { isName } from '@/lib/frameworks';
import { getPageImage, source } from '@/lib/source';

export const revalidate = false;

export async function GET(_req: Request, { params }: RouteContext<'/og/[...slug]'>) {
  const { slug } = await params;
  const page = source.getPage(slug.slice(0, -1));
  const [name] = slug;
  if (!page || !isName(name)) notFound();

  return new ImageResponse(
    <DefaultImage
      title={page.data.title}
      description={page.data.description}
      icon={<Icon name={name} width={64} height={64} />}
      site={name}
      primaryColor={name === 'someone' ? 'rgba(255,197,61,0.3)' : 'rgba(92,200,255,0.3)'}
      primaryTextColor={name === 'someone' ? '#ffc53d' : '#5cc8ff'}
    />,
    {
      width: 1200,
      height: 630,
      format: 'webp',
    },
  );
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({
    lang: page.locale,
    slug: getPageImage(page).segments,
  }));
}
