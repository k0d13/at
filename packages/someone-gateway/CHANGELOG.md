# @atsomeone/gateway

## 0.4.0

### Minor Changes

- 3543498: Make `client.gateway.shards` a collection by shard ID, so `shards.get(0)` works. Use `shards.size` instead of `shards.length`

### Patch Changes

- b58f860: Fix `channel.join()` timing out after a restart that resumes the session, when the bot was already in the channel

## 0.3.0

### Minor Changes

- c3b558d: Take `token` directly in the client options and other credentials in the plugins that use them, such as `new Interactions({ publicKey })` and `new Gateway({ token, intents })`, rather than in `env`. `relaySecret` is now `secret` on `Relay` and `RelayedEvents`, `Authorization` is now in `@atsomeone/http/oauth2` and needs the `OAuth2` plugin, `MissingEnvError` is now `MissingCredentialError`, and `client.env` is gone
- 6abc8f6: Rename `Product` to `SKU` across both libraries. Add Discord fields, options and reaction details. Pins, thread lists, scheduled event users, audit logs and searches now return structured results.
- cb01b04: Add `guild.shard` to get the shard a server is on, and replace `client.gateway.send` with `shard.send`

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- 0446cbe: Add opt-in caching with a limit for each resource, so update events can include the old version
- 08ef664: Report failures through one client-wide error event, with an error class and debugging data for each cause
- 9933dc6: Fetch members and voice channel details over the gateway to save on requests
- 9a48468: Save gateway sessions to a store, so a restarted bot can catch up on events it missed
- 7a79cd5: Receive events over the gateway, with sharding and automatic reconnects
- f01d6f3: Read the presences of members and set the bot's own
- 0d48919: Add a raw event for every gateway payload, and a method to send your own
- 495cfb0: Relay gateway events to bots that run on serverless hosts
- 9981c37: Report the ping and status of each shard, with events for when one connects or disconnects
- ec61130: Split shards between processes, for bots too big for one
- a5e3166: Join voice channels to play and receive audio
