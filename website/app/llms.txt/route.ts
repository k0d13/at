import { frameworks, names } from '@/lib/frameworks';
import { siteName, siteUrl } from '@/lib/site';
import { getPages } from '@/lib/source';

export const revalidate = false;

/** Every page and what it is about, for language models to find the one they need. */
export function GET() {
  const sections = names.map((name) => {
    const lines = getPages(name).map(({ url, data }) => {
      const link = new URL(`${url}.mdx`, siteUrl);
      return `- [${data.title}](${link}): ${data.metaDescription}`;
    });
    return `## ${frameworks[name].title}\n\n${lines.join('\n')}`;
  });

  const intro = `# ${siteName}\n\n> Two Discord frameworks for TypeScript, serverless first. In code they are \`atsomeone\` and \`ateveryone\`.`;
  const all = `All of it in one file: ${new URL('/llms-full.txt', siteUrl)}`;
  return new Response([intro, all, ...sections].join('\n\n'));
}
