import { notFound } from 'next/navigation';
import { ImageResponse } from 'takumi-js/response';
import { HomeImage, PageImage } from '@/components/social-image';
import { isName } from '@/lib/frameworks';
import { imageSize } from '@/lib/site';
import { getPageImage, homeImage, source } from '@/lib/source';

export const revalidate = false;

export async function GET(_req: Request, { params }: RouteContext<'/og/[...slug]'>) {
  const { slug } = await params;
  // Not every app that shows links can show WebP
  const options = { ...imageSize, format: 'png' } as const;
  if (slug.join('/') === homeImage.segments.join('/')) {
    return new ImageResponse(<HomeImage />, options);
  }

  const page = source.getPage(slug.slice(0, -1));
  const [name] = slug;
  if (!page || !isName(name)) notFound();

  const { title = '', description } = page.data;
  return new ImageResponse(
    <PageImage name={name} title={title} description={description} />,
    options,
  );
}

export function generateStaticParams() {
  const images = [homeImage, ...source.getPages().map(getPageImage)];
  return images.map(({ segments }) => ({ slug: segments }));
}
