# ateveryone

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- c3b558d: Take `token` directly in the client options and other credentials in the plugins that use them, such as `new Interactions({ publicKey })` and `new Gateway({ token, intents })`, rather than in `env`. `relaySecret` is now `secret` on `Relay` and `RelayedEvents`, `Authorization` is now in `@atsomeone/http/oauth2` and needs the `OAuth2` plugin, `MissingEnvError` is now `MissingCredentialError`, and `client.env` is gone
- 6abc8f6: Rename `Product` to `SKU` across both libraries. Add Discord fields, options and reaction details. Pins, thread lists, scheduled event users, audit logs and searches now return structured results.

## 0.2.0

### Minor Changes

- c8478b7: Type the server and member as always present in commands limited to servers, and add `GuildOnly` to do the same for their actions
- f60c1fd: Make `denied` optional on `UserPermissions`, `BotPermissions` and `Purchases`, which throw without it. Existing ones may need the `override` keyword
- e8be4ab: Add `selected` to menus and modal fields, to fill them in with values, objects or IDs

### Patch Changes

- c681a6f: Accept emoji objects in buttons, menus and choices
- 732a003: Replace the files on a message when a view updates, rather than adding to them

## 0.1.0

### Minor Changes

- abd33ee: Include skills that teach coding agents how to use the package
- 05ab72f: Add app plugins that run around commands, actions, events and tasks
- a04f518: Use buttons and select menus inside the discord.js builders
- f3883d9: Add buttons and select menus that carry their own typed state, so they keep working after a restart
- cab21a7: Define slash, user and message commands as classes, with typed options, subcommands and autocomplete
- 8547879: Register commands with `ateveryone deploy`, which shows what will change
- 08ef664: Report failures through one client-wide error event, with an error class and debugging data for each cause
- 5b0d173: Handle events from any client plugin with a class for each
- 7eb7ed0: Host an app on Node servers, AWS Lambda and anything that uses fetch handlers
- f730668: Add linked roles, so servers can give roles based on data from your app
- 2a6c15c: Add middlewares for commands and actions, with built-in checks for permissions and purchases
- 3b4db91: Add modals with typed fields and state
- a48cabd: Narrow options, menus and fields to their choices and channel types, and let state be a boolean, a list of allowed values or optional
- 9b8b3f3: Add overflow menus, with a class to handle each item
- ef12e2f: Add views, messages made from state with buttons that change it, which can also be sent and updated outside an interaction
