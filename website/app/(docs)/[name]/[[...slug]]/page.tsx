import { getBreadcrumbItems } from 'fumadocs-core/breadcrumb';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { JsonLd } from '@/components/json-ld';
import { getMDXComponents } from '@/components/mdx';
import { withMentions } from '@/components/mention';
import { frameworks, isName } from '@/lib/frameworks';
import { gitConfig } from '@/lib/layout.shared';
import { createMetadata, siteName, siteUrl } from '@/lib/site';
import { getPageImage, getTree, source } from '@/lib/source';

export default async function Page({ params }: PageProps<'/[name]/[[...slug]]'>) {
  const { name, slug = [] } = await params;
  const page = source.getPage([name, ...slug]);
  if (!page || !isName(name)) notFound();

  const parents = getBreadcrumbItems(page.url, getTree(name), { includePage: false });
  const breadcrumbs = [
    { name: siteName, url: '/' },
    ...(slug.length ? [{ name: frameworks[name].title, url: `/${name}` }] : []),
    ...parents.filter(({ url }) => url),
    { name: slug.length ? page.data.title : frameworks[name].title, url: page.url },
  ];

  const { body: MDX, toc } = await page.data.load();

  return (
    <DocsPage
      toc={toc.map((item) => ({ ...item, title: withMentions(item.title) }))}
      full={page.data.full}
    >
      <JsonLd
        data={{
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: new URL(item.url ?? '/', siteUrl).href,
          })),
        }}
      />
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{withMentions(page.data.description)}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b pb-6">
        <MarkdownCopyButton markdownUrl={`${page.url}.mdx`} />
        <ViewOptionsPopover
          markdownUrl={`${page.url}.mdx`}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/website/content/${page.path}`}
        />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.getPages().map(({ slugs: [name, ...slug] }) => ({ name, slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/[name]/[[...slug]]'>): Promise<Metadata> {
  const { name, slug = [] } = await params;
  const page = source.getPage([name, ...slug]);
  if (!page || !isName(name)) notFound();

  const { metaTitle, metaDescription } = page.data;
  const { title, keywords } = frameworks[name];
  const metadata = createMetadata({
    // The first page of each says whose it is already
    title: slug.length ? `${metaTitle} - ${title}` : metaTitle,
    description: metaDescription,
    url: page.url,
    image: getPageImage(page).url,
  });

  return {
    ...metadata,
    keywords: [...keywords],
    alternates: { ...metadata.alternates, types: { 'text/markdown': `${page.url}.mdx` } },
  };
}
