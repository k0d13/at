# Documentation site

This is [at.js.org](https://at.js.org). To work on it, run these from the root of the repository, then open [your copy](http://localhost:3000).

```sh
pnpm install
pnpm --filter website dev
```

## Two sets of docs

@someone and @everyone each have their own docs, at `/someone` and `/everyone`, with their own sidebar, colour and search. A page belongs to one of them. If both need it, put it where the code is and link to it from the other.

## Edit a page

1. Find it under [content](./content). Each starts with a title and description, which the page shows, and a `metaTitle` and `metaDescription`, which search results do. Say Discord in those, as people see them without the rest of the site. Keep them under about 45 and 160 letters.
2. For a new page, add its file name, without `.mdx`, to the `meta.json` next to it, under the heading it suits. Its address follows its path under `content`, such as `/someone/channels`. To put it in a submenu, add it to that one's `meta.json` instead, such as [the gateway's](./content/someone/gateway/meta.json).
3. Run `pnpm --filter website types:check` and `pnpm --filter website build` before publishing.

Write @someone and @everyone as they are here. The site gives each its own @ and colour, other than in code. In the docs of @someone, `<WithEveryone title="…">` is a callout for what @everyone makes easier. Give each guide one.

## Where things are

- [Content loader](./lib/source.ts) finds the pages.
- [Documentation routes](./app/%28docs%29) show them.
- [Home](./app/%28home%29) is outside the docs layout.
- [Metadata](./lib/site.ts) is what search engines and link previews get, with [the pictures](./components/social-image.tsx) for them.
- [Search](./app/api/search/route.ts), [all of it as text](./app/llms-full.txt/route.ts) and [each page as Markdown](./app/llms.mdx) use the same content.
