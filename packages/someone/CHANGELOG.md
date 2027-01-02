# atsomeone

## 0.4.0

### Minor Changes

- a4eb994: Accept the contents of a file, such as a `Buffer` or `ArrayBuffer`, for avatars, banners, icons, emojis, event covers and soundboard sounds, as well as a data URI
- f7bcff1: Add `channel.permissionOverwrites.edit()` to change single permissions and keep the rest, and accept IDs in `create` and `edit`. `overwrite.edit()` now works the same way, rather than replacing each list, so clear permissions with `inherit`

## 0.3.0

### Minor Changes

- 32af86e: Move `channel.deleteMessages` to `channel.messages.bulkDelete`
- c9d6b8c: Rename `SlashCommandInteraction` to `ChatInputCommandInteraction` and `isSlashCommand` to `isChatInputCommand`, as in Discord's docs
- c3b558d: Take `token` directly in the client options and other credentials in the plugins that use them, such as `new Interactions({ publicKey })` and `new Gateway({ token, intents })`, rather than in `env`. `relaySecret` is now `secret` on `Relay` and `RelayedEvents`, `Authorization` is now in `@atsomeone/http/oauth2` and needs the `OAuth2` plugin, `MissingEnvError` is now `MissingCredentialError`, and `client.env` is gone
- 32af86e: Rename `presence.devices` to `presence.clientStatus`, as in Discord's docs
- 32af86e: Add `role.comparePositionTo` to compare and sort roles
- 6abc8f6: Rename `Product` to `SKU` across both libraries. Add Discord fields, options and reaction details. Pins, thread lists, scheduled event users, audit logs and searches now return structured results.
- c9d6b8c: Rename `isComponent` and `ComponentInteraction` to `isMessageComponent` and `MessageComponentInteraction`, and `isModal` and `ModalInteraction` to `isModalSubmit` and `ModalSubmitInteraction`, as in Discord's docs
- 32af86e: Add `member.permissions` for permissions known without a request, and move channel permissions from `member.fetchPermissions` to `member.permissionsIn`
- 32af86e: Take a duration in milliseconds in `member.timeout`, rather than a date
- cdc86fd: Replace `options.get` with a method for each type, such as `options.getString`, and `fields.get` with ones such as `fields.getTextInputValue`. `options.member` is now `options.getMember`

## 0.2.0

### Minor Changes

- b1eb311: Add `channel.voiceStates`, `member.voice` and `state.channelId` to see who is in which voice channel
- aed719a: Add `message.findComponent` to search nested components with a function
- 85e7a8a: Read the bot's bio in a server from the member that `editMe` returns
- 7a3d6bb: Add `member.roles.has` to check for a role without the role cache, including `@everyone`

### Patch Changes

- c681a6f: Accept emoji objects in buttons, menus and choices

## 0.1.0

### Minor Changes

- abd33ee: Include skills that teach coding agents how to use the package
- b537e93: Add the bot's application, with methods to register and edit its commands
- 0446cbe: Add opt-in caching with a limit for each resource, so update events can include the old version
- f06d77e: Add a class for each kind of channel, including threads, forums and stages
- e11abba: Let client plugins add or override methods on structures and run around every request to Discord
- 6644c94: Add a client with plugins, typed events and direct access to the Discord API
- d4a5a43: Add custom emojis, stickers and polls
- 08ef664: Report failures through one client-wide error event, with an error class and debugging data for each cause
- c8fc7ba: Add typed interactions for commands, components and modals, with methods to reply to each
- a7840eb: Add invites, webhooks and scheduled events
- f730668: Add linked roles, so servers can give roles based on data from your app
- 51b3fb8: Add messages, with typed embeds and components
- 0212cef: Add bans, bulk bans, audit logs, auto moderation and member search
- f730668: Add an OAuth2 plugin for logging in with Discord
- a1282ad: Work out what a member can do in a channel and who outranks who
- 750a895: Add pins, reactions, channel permissions and announcement channels
- f01d6f3: Read the presences of members and set the bot's own
- 163e3c6: Add products, entitlements and subscriptions, with test purchases for development
- f1e8c1c: Add server onboarding, welcome screens, templates, widgets and integrations
- 173d127: Add users, servers, members and roles, with methods to fetch and manage them
- 545e5e2: Add stages, soundboards and voice controls for members
