import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { ArrowRight } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon, Wordmark } from '@/components/logo';
import { Mention } from '@/components/mention';
import { frameworks, isName, type Name } from '@/lib/frameworks';
import { baseOptions } from '@/lib/layout.shared';
import { getTree } from '@/lib/source';

const backgrounds = { someone: 'bg-(--someone)', everyone: 'bg-(--everyone)' };

function OtherDocs({ name }: { name: Name }) {
  const { tagline } = frameworks[name];

  return (
    <Link
      href={`/${name}`}
      className="group flex items-center gap-2.5 rounded-lg p-2 text-sm transition-colors hover:bg-fd-accent"
    >
      <Icon
        name={name}
        className={`size-8 shrink-0 rounded-md p-1 text-(--ink) ${backgrounds[name]}`}
      />
      <span className="flex flex-col">
        <span className="font-medium">
          Go to <Mention name={name} />
        </span>
        <span className="text-xs text-fd-muted-foreground">{tagline}</span>
      </span>
      <ArrowRight className="ms-auto size-4 text-fd-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export default async function Layout({ children, params }: LayoutProps<'/[name]'>) {
  const { name } = await params;
  if (!isName(name)) notFound();

  return (
    <DocsLayout
      {...baseOptions()}
      tree={getTree(name)}
      tabs={false}
      nav={{
        title: (
          <span className={`rounded-lg px-2.5 py-1.5 text-(--ink) ${backgrounds[name]}`}>
            <Wordmark name={name} className="h-6" />
          </span>
        ),
      }}
      sidebar={{
        // Folders are only headings here, so nothing is hidden
        defaultOpenLevel: 1,
        footer: (
          <div className="mt-2 border-t pt-2">
            <OtherDocs name={name === 'someone' ? 'everyone' : 'someone'} />
          </div>
        ),
      }}
      containerProps={{ className: `docs-${name}` }}
    >
      {children}
    </DocsLayout>
  );
}

export async function generateMetadata({ params }: LayoutProps<'/[name]'>): Promise<Metadata> {
  const { name } = await params;
  if (!isName(name)) return {};
  const { title } = frameworks[name];

  return { title: { template: `%s - ${title}`, default: title } };
}
