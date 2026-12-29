# A colour previewer with a menu, a button and a modal

`/colour` shows a colour, with a menu to pick another and a button to type in your own. Everything is in [colour.ts](./src/colour.ts), in the order you would come across it.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-actions register   # tell Discord about the commands
pnpm -C examples/ateveryone-actions start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/colour`.

## Where to look

| Concern                              | Where in `src/colour.ts`                |
| ------------------------------------ | --------------------------------------- |
| Options with fixed choices           | `Colour`                                |
| Saying what a command sends          | `actions`, on `Colour` and `OpenCustom` |
| A select menu that edits its message | `PickColour`                            |
| A button that remembers something    | `state`, on `OpenCustom`                |
| Filling in a modal before it opens   | `CustomColour.with({}, { fields })`     |
| A field that can be left empty       | `name`, on `CustomColour`               |

## What the button remembers

`OpenCustom.with({ from: color })` puts the colour in the button's custom id, and `run` gets it back as `from`. Each change of colour sends a new button, so it always has the one being shown. Nothing is stored, so the button still works after the bot restarts. It is not secret, and has room for about 160 letters.

Further reading: [actions](../../website/content/everyone/actions.mdx). For the same idea without @everyone, see [`atsomeone-interactions`](../atsomeone-interactions).
