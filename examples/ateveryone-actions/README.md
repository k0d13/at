# A colour previewer with a menu, a button and a modal

`/colour` shows a colour, with a menu to pick another and a button to type in your own. That is all in [colour.ts](./src/colour.ts), in the order you would come across it. `/colours` goes through them all one at a time, from [colours.ts](./src/colours.ts).

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet.

```sh
pnpm -C examples/ateveryone-actions register   # tell Discord about the commands
pnpm -C examples/ateveryone-actions start      # prints a temporary public address
```

In the developer portal, set that address as the Interactions Endpoint URL. It is a new one each time you start.

Then try `/colour` and `/colours`.

## Where to look

| Concern                              | Where in `src/colour.ts`                |
| ------------------------------------ | --------------------------------------- |
| Options with fixed choices           | `Colour`                                |
| Saying what a command sends          | `actions`, on `Colour` and `OpenCustom` |
| A select menu that edits its message | `PickColour`                            |
| A button that remembers something    | `state`, on `OpenCustom`                |
| Filling in a modal before it opens   | `CustomColour.with({}, { fields })`     |
| A field that can be left empty       | `name`, on `CustomColour`               |

In `src/colours.ts`, `ColourList` is a view with buttons to go through it and a menu above them to jump to a colour, made with `@discordjs/builders`. Only whoever asked for it can use them.

## What the button remembers

`OpenCustom.with({ from: color })` puts the colour in the button's custom id, and `run` gets it back as `from`. Each change of colour sends a new button, so it always has the one being shown. Nothing is stored, so the button still works after the bot restarts. It is not secret, and has room for about 160 letters.

Further reading: [actions](https://at.js.org/everyone/actions) and [views](https://at.js.org/everyone/views). For the same idea without @everyone, see [`atsomeone-interactions`](../atsomeone-interactions).
