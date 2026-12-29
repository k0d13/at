import type { Metadata } from 'next';

/** Where the site is for everyone else, even from a preview of it. */
export const siteUrl = new URL(
  `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'at-apteryx.vercel.app'}`,
);

export const siteName = '@someone and @everyone';

export const imageSize = { width: 1200, height: 630 };

/** What a page tells search engines, and apps that show a preview of its link. */
export function createMetadata(options: {
  title: string;
  description: string;
  url: string;
  image: string;
}): Metadata {
  const { title, description, url, image } = options;
  const images = [{ url: image, alt: title, type: 'image/png', ...imageSize }];

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', locale: 'en_GB', siteName, title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}
