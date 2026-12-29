import * as stepsComponents from 'fumadocs-ui/components/steps';
import * as tabsComponents from 'fumadocs-ui/components/tabs';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';
import type { ComponentProps, CSSProperties, ReactNode } from 'react';
import { Icon } from './logo';
import { Mention, withMentions } from './mention';

const { Callout, Card } = defaultMdxComponents;

/** A callout in the docs of @someone, for what @everyone makes easier. */
function WithEveryone({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Callout
      title={withMentions(title)}
      icon={<Icon name="everyone" className="size-5 shrink-0 text-(--everyone-text)" />}
      style={{ '--callout-color': 'var(--everyone-text)' } as CSSProperties}
    >
      {children}
    </Callout>
  );
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    ...tabsComponents,
    ...stepsComponents,
    Card: ({ title, ...props }: ComponentProps<typeof Card>) => (
      <Card title={withMentions(title)} {...props} />
    ),
    Mention,
    WithEveryone,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
