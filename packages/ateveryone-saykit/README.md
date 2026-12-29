<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# @ateveryone/saykit

> [SayKit](https://saykit.js.org) translations for [@everyone](../ateveryone).

Write anything a bot says with `` say`...` ``, including the names of commands. Commands are registered in every language, and replies are in the language of whoever used it.

## Install

```sh
pnpm add @ateveryone/saykit ateveryone atsomeone saykit
pnpm add -D @saykit/config @saykit/format-json @saykit/transform-js unplugin-saykit tsdown
```

SayKit compiles your code, so a bot with it needs a build. The [example](../../examples/ateveryone-saykit) uses tsdown, and has the [`saykit.config.ts`](../../examples/ateveryone-saykit/saykit.config.ts) and [`tsdown.config.ts`](../../examples/ateveryone-saykit/tsdown.config.ts) to copy.

## Set up the catalogue

```ts title="src/i18n.ts"
import { AsyncLocalStorage } from 'node:async_hooks';
import { createCatalogue, createScope } from 'saykit';
import en from './locales/en.js';
import fr from './locales/fr.js';

export const catalogue = createCatalogue({ en, fr });
export const scope = createScope(new AsyncLocalStorage());
export const { say } = scope;
```

The first locale is the one you write in. The `AsyncLocalStorage` keeps people using the bot at once from getting each other's language.

## Usage

```ts
import { SayKit } from '@ateveryone/saykit';
import { App, Command, UserOption } from 'ateveryone';
import { catalogue, say, scope } from './i18n.ts';

class Hug extends Command {
  name = say`hug`;
  description = say`Hug someone`;
  override options = {
    who: new UserOption({ name: say`who`, description: say`Who to hug`, required: true }),
  };

  async run(interaction: Command.Interaction<Hug>, { who }: Command.Options<Hug>) {
    await interaction.reply(say`${interaction.user} hugs ${who}`);
  }
}

const app = new App({
  client,
  commands: [Hug],
  extensions: [new SayKit({ catalogue, scope })],
});
```

- `say` works in the fields of commands, actions, their options and linked roles, in methods and in middlewares.
- Keep mentions whole, as `${user}` or `${userMention(id)}`. SayKit puts invisible marks around each value, which break one written as `<@${id}>`.
- For something the whole server reads, get its language with `const say = catalogue.locale(catalogue.match(interaction.guildLocale))`.

## Registering commands

Give `ateveryone deploy` the built file:

```sh
pnpm saykit extract
pnpm tsdown
pnpm ateveryone deploy dist/index.mjs
```

## Documentation

[Translations](../../website/content/everyone/translations.mdx) · [API reference](../../website/content/everyone/api/saykit.mdx) · [SayKit](https://saykit.js.org) · [@everyone](../ateveryone) · [Example](../../examples/ateveryone-saykit)
