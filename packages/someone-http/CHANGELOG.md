# @atsomeone/http

## 0.4.0

No changes in this release.

## 0.3.0

### Minor Changes

- c3b558d: Take `token` directly in the client options and other credentials in the plugins that use them, such as `new Interactions({ publicKey })` and `new Gateway({ token, intents })`, rather than in `env`. `relaySecret` is now `secret` on `Relay` and `RelayedEvents`, `Authorization` is now in `@atsomeone/http/oauth2` and needs the `OAuth2` plugin, `MissingEnvError` is now `MissingCredentialError`, and `client.env` is gone

## 0.2.0

No changes in this release.

## 0.1.0

### Minor Changes

- 08ef664: Report failures through one client-wide error event, with an error class and debugging data for each cause
- 12e063f: Receive interactions over HTTP, so bots can run on serverless hosts
- f730668: Add an OAuth2 plugin for logging in with Discord
- 3c1e34d: Receive webhook events over HTTP, such as installs and purchases
