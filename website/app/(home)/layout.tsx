import { HomeLayout } from 'fumadocs-ui/layouts/home';
import type { ReactNode } from 'react';
import { Icon } from '@/components/logo';
import { Mention } from '@/components/mention';
import { names } from '@/lib/frameworks';
import { baseOptions } from '@/lib/layout.shared';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <HomeLayout
      {...baseOptions()}
      nav={{
        title: (
          <span className="flex overflow-hidden rounded-md text-(--ink)">
            <Icon name="someone" className="size-7 bg-(--someone) p-0.5" />
            <Icon name="everyone" className="size-7 bg-(--everyone) p-0.5" />
            <span className="sr-only">Home</span>
          </span>
        ),
      }}
      links={names.map((name) => ({
        text: <Mention name={name} />,
        url: `/${name}`,
      }))}
    >
      {children}
    </HomeLayout>
  );
}
