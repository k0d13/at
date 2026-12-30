<p align="center">
  <img src="../../assets/ateveryone.svg" alt="@everyone" height="96" />
</p>

# @ateveryone/saykit

> [SayKit](https://saykit.js.org) translations for [@everyone](../ateveryone).

The `say` tag marks command names, options and replies for translation. Discord displays commands in each configured language, and the plugin selects the caller's locale for replies.

## Install

```sh
pnpm add @ateveryone/saykit ateveryone atsomeone saykit
pnpm add -D @saykit/config @saykit/format-json @saykit/transform-js unplugin-saykit tsdown
```

SayKit transforms the source during the build. The [tickets example](../../examples/ateveryone-tickets) includes a working [SayKit configuration](../../examples/ateveryone-tickets/saykit.config.ts) and [tsdown build](../../examples/ateveryone-tickets/tsdown.config.ts).

## Catalogue and scope

```ts title="src/i18n.ts"
import { AsyncLocalStorage } from 'node:async_hooks';
import { createCatalogue, createScope } from 'saykit';
import en from './locales/en.js';
import fr from './locales/fr.js';

export const catalogue = createCatalogue({ en, fr });
export const scope = createScope(new AsyncLocalStorage());
export const { say } = scope;
```

The first locale is the source language. `AsyncLocalStorage` keeps each interaction's locale separate, even when several users run commands at once.

## Localised commands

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

export const app = new App({
  client,
  commands: [Hug],
  plugins: [new SayKit({ catalogue, scope })],
});
```

`say` also works in actions, linked roles, methods and middleware.

## Registering commands

`ateveryone deploy` reads the compiled entry point. The build uses translations from the extracted catalogue.

```sh
pnpm saykit extract
pnpm tsdown
pnpm ateveryone deploy dist/index.mjs
```

## Documentation

[Translations](https://at.js.org/everyone/translations) · [API reference](https://at.js.org/everyone/api/saykit) · [SayKit](https://saykit.js.org) · [@everyone](../ateveryone) · [Example](../../examples/ateveryone-tickets)
