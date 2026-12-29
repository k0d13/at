import type { MetadataRoute } from 'next';
import { siteUrl } from '@/lib/site';
import { source } from '@/lib/source';

export default function sitemap(): MetadataRoute.Sitemap {
  const urls = ['/', ...source.getPages().map((page) => page.url)];
  return urls.map((url) => ({ url: new URL(url, siteUrl).href }));
}
