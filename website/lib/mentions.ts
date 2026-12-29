import { isName, type Name } from './frameworks';

/** Splits text around each `@someone` and `@everyone`, which become a name. */
export function splitMentions(text: string): (string | { name: Name })[] {
  return text
    .split(/(?<!\w)@(someone|everyone)\b/)
    .map((part, index) => (index % 2 && isName(part) ? { name: part } : part))
    .filter((part) => part !== '');
}

interface Node {
  type: string;
  tagName?: string;
  value?: string;
  children?: Node[];
  [key: string]: unknown;
}

/** Makes each mention in a page a `<Mention>`, other than those in code. */
export function rehypeMentions() {
  return function visit(node: Node) {
    if (node.tagName === 'code' || node.tagName === 'pre') return;

    node.children = node.children?.flatMap((child) => {
      if (child.type !== 'text' || !child.value) {
        visit(child);
        return child;
      }

      return splitMentions(child.value).map((part): Node => {
        if (typeof part === 'string') return { type: 'text', value: part };
        return {
          type: 'mdxJsxTextElement',
          name: 'Mention',
          attributes: [{ type: 'mdxJsxAttribute', name: 'name', value: part.name }],
          // The table of contents shows these, as it does not know the component
          children: [{ type: 'text', value: `@${part.name}` }],
        };
      });
    });
  };
}
