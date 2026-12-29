# A role for people who bake enough

`/bake` bakes a cookie. A server can have a role for people who have baked enough of them, which Discord gives out by itself once they link their account.

## Run from the repository root

[Set up the examples](../README.md#setting-up) first, if you have not yet. This one also needs `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` in `.env`, from **OAuth2** in the developer portal. Then:

```sh
pnpm -C examples/ateveryone-linked-roles register   # tell Discord about the command and the role
pnpm -C examples/ateveryone-linked-roles start      # prints a temporary public address
```

That same address goes in three places in the developer portal. It is a new one each time you start:

- **General Information > Interactions Endpoint URL**
- **General Information > Linked Roles Verification URL**
- **OAuth2 > Redirects**, with no `/` on the end

Then, in your server:

1. Make a role in **Server Settings > Roles**, and under **Links** add your app. Ask for at least 2 cookies.
2. Use `/bake`, then pick **Linked Roles** from the server's menu and link your account.
3. Use `/bake` again, and you should get the role.

## Where to look

| Concern                                | Where                                           |
| -------------------------------------- | ----------------------------------------------- |
| What a server can ask for              | `Baker`, in `src/baker.ts`                      |
| Someone linking their account          | `Link`, in `src/baker.ts`                       |
| Telling Discord when something changes | The end of `run`, in `src/bake.ts`              |
| Keeping people's tokens                | `src/store.ts`, and `STORE` in `wrangler.jsonc` |

## Before you deploy it

The tokens in `STORE` let anyone who has them act for those people, so keep whatever you use private.

Further reading: [linked roles](../../website/content/everyone/linked-roles.mdx) and [logging in](../../website/content/someone/oauth2.mdx).
