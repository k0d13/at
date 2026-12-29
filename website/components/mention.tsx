import { cloneElement, createElement, Fragment, isValidElement, type ReactNode } from 'react';
import type { Name } from '@/lib/frameworks';
import { splitMentions } from '@/lib/mentions';
import { Icon } from './logo';

const colours = { someone: 'text-(--someone-text)', everyone: 'text-(--everyone-text)' };

/** The name of a framework in text, with its own @ and colour. */
export function Mention({ name }: { name: Name }) {
  return (
    <span className={`whitespace-nowrap ${colours[name]}`}>
      <Icon name={name} className="-my-[0.28em] me-[0.12em] inline size-[1.1em] align-baseline" />
      {/* Not seen, but still there to copy, find and read aloud */}
      <span className="text-[0px] leading-[0]">@</span>
      {name}
    </span>
  );
}

/** Swaps each mention in what is given for a `Mention`. */
export function withMentions(node: ReactNode): ReactNode {
  if (typeof node === 'string') {
    const parts = splitMentions(node).map((part) =>
      typeof part === 'string' ? part : <Mention key={part.name} name={part.name} />,
    );
    return createElement(Fragment, null, ...parts);
  }

  if (Array.isArray(node)) return createElement(Fragment, null, ...node.map(withMentions));

  if (isValidElement<{ children?: ReactNode }>(node) && node.type !== 'code') {
    const { children } = node.props;
    return children ? cloneElement(node, undefined, withMentions(children)) : node;
  }

  return node;
}
