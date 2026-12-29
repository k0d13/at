import { flattenTree, type Root } from 'fumadocs-core/page-tree';
import { type InferPageType, loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import { defineDocs } from 'fumadocs-mdx/macro';
import { withMentions } from '@/components/mention';
import { frameworks, type Name } from './frameworks';
import { rehypeMentions } from './mentions';
import { siteUrl } from './site';

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
const text = pageSchema.shape.title.unwrap();

const docs = defineDocs({
  dir: 'content',
  docs: {
    schema: pageSchema.extend({
      // For search results, where a page is seen without the others around it
      metaTitle: text,
      metaDescription: text,
    }),
    mdxOptions: applyMdxPreset({ rehypePlugins: [rehypeMentions] }),
  },
  meta: {
    schema: metaSchema,
  },
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: '/',
  source: docs.toFumadocsSource(),
  plugins: [
    lucideIconsPlugin(),
    {
      transformPageTree: {
        // Shown on the links to the previous and next page
        file: (node) => ({ ...node, description: withMentions(node.description) }),
      },
    },
  ],
});

/** The pages of one framework, without the other's. */
export function getTree(name: Name): Root {
  const folder = source
    .getPageTree()
    .children.find((node) => node.type === 'folder' && node.$id?.endsWith(name));
  if (folder?.type !== 'folder') throw new Error(`There is no content for ${name}`);

  return { $id: name, name: frameworks[name].title, children: folder.children };
}

/** The pages of one framework, in the order of its sidebar. */
export function getPages(name: Name) {
  const pages = new Map(source.getPages().map((page) => [page.url, page]));
  return flattenTree(getTree(name).children).map(({ url }) => pages.get(url)!);
}

export const homeImage = { segments: ['image.png'], url: '/og/image.png' };

export function getPageImage(page: InferPageType<typeof source>) {
  const segments = [...page.slugs, 'image.png'];

  return {
    segments,
    url: `/og/${segments.join('/')}`,
  };
}

export async function getLLMText(page: InferPageType<typeof source>) {
  const processed = await page.data.getText('processed');

  const { title } = frameworks[page.slugs[0] as Name];

  return `# ${page.data.title} - ${title}

${new URL(page.url, siteUrl)}

${processed}`;
}
