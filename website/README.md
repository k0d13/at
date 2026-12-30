# Documentation site

[at.js.org](https://at.js.org) hosts the @someone and @everyone documentation. The development server runs at [localhost:3000](http://localhost:3000). Run these commands from the repository root.

```sh
pnpm install
pnpm --filter website dev
```

## Content structure

The `/someone` and `/everyone` sections have separate navigation, colours and search results. Document shared behaviour in the section that owns the implementation and link to it from the other section.

## Pages and navigation

Pages live under [content](./content). The path determines the URL, so `content/someone/channels.mdx` becomes `/someone/channels`.

- `title` and `description` appear on the page.
- `metaTitle` and `metaDescription` appear in search results. Mention Discord where it provides context. Aim for about 45 and 160 characters respectively.
- The nearest `meta.json` lists page names without `.mdx`. Submenus have their own index, such as the [gateway submenu](./content/someone/gateway/meta.json).

## Writing style

Keep step-by-step instructions in the Quickstarts. Other guides should explain a concept, show a focused example and make behaviour easy to look up by heading. Keep examples independent where possible.

Write @someone and @everyone as plain text. The site styles both names outside code blocks. In each @someone guide, use `<WithEveryone title="…">` for a short pitch about what @everyone makes easier. A conversational title works well here.

## Checks

Run `pnpm --filter website types:check` and `pnpm --filter website build` before publishing.

## Site layout

- [Content loader](./lib/source.ts) discovers pages.
- [Documentation routes](./app/%28docs%29) render both sections.
- [Home page](./app/%28home%29) uses a separate layout.
- [Metadata](./lib/site.ts) and [social images](./components/social-image.tsx) control search snippets and link previews.
- [Search](./app/api/search/route.ts), [full text](./app/llms-full.txt/route.ts) and [Markdown exports](./app/llms.mdx) share the same content.
