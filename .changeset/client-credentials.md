---
'atsomeone': minor
'@atsomeone/gateway': minor
'@atsomeone/http': minor
'ateveryone': minor
---

Take `token` directly in the client options and other credentials in the plugins that use them, such as `new Interactions({ publicKey })` and `new Gateway({ token, intents })`, rather than in `env`. `relaySecret` is now `secret` on `Relay` and `RelayedEvents`, `Authorization` is now in `@atsomeone/http/oauth2` and needs the `OAuth2` plugin, `MissingEnvError` is now `MissingCredentialError`, and `client.env` is gone
