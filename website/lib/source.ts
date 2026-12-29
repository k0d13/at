import type { Root } from 'fumadocs-core/page-tree';
import { type InferPageType, loader } from 'fumadocs-core/source';
import { lucideIconsPlugin } from 'fumadocs-core/source/lucide-icons';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { applyMdxPreset } from 'fumadocs-mdx/config';
import { defineDocs } from 'fumadocs-mdx/macro';
import { withMentions } from '@/components/mention';
import { frameworks, type Name } from './frameworks';
import { rehypeMentions } from './mentions';

// You can customise Zod schemas for frontmatter and `meta.json` here
// see https://fumadocs.dev/docs/mdx/collections
const docs = defineDocs({
  dir: 'content',
  docs: {
    schema: pageSchema,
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

export function getPageImage(page: InferPageType<typeof source>) {
  const segments = [...page.slugs, 'image.webp'];

  return {
    segments,
    url: `/og/${segments.join('/')}`,
  };
}

export async function getLLMText(page: InferPageType<typeof source>) {
  const processed = await page.data.getText('processed');

  return `# ${page.data.title}

${processed}`;
}
