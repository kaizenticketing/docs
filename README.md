# ticketing-docs

The partner documentation at [docs.ktckts.com](https://docs.ktckts.com), built with
[Astro Starlight](https://starlight.astro.build).

Pages live in `src/content/docs`. Anything in `public/` is served as-is, which is
where the datafeed sample JSON files sit.

## The API references

`src/content/docs/api/management/` and `src/content/docs/api/commerce/` are
generated - do not edit them, and git ignores them.
[GraphQL-Markdown](https://graphql-markdown.dev) writes each one from
`schema/<api>.json` before every `astro dev` and `astro build` (the integration
in `astro.config.mjs`, with a project per API in `graphql.config.mjs`): a page
per query and mutation under Operations, and a page per type under Types.
`src/api/<api>/index.md` is its overview page.

- `src/modules/graphql-markdown.cjs` extends GraphQL-Markdown's Starlight
  formatter to drop the parent prefix (`saveEvent.andPublish`), which its
  `parentTypePrefix` setting should do but does not in 1.2.0.
- `src/styles/custom.css` keeps its argument and field headings at body size.

`schema/management.json` and `schema/commerce.json` come from ticketing's "API
Reference Release" workflow, which writes them here, as the
`ticketing-release-sync` GitHub App, for every published release. Each is the
API's schema without what only Kaizen users can reach, so it holds nothing that
is not on the site. Without it, that API's reference is the overview page alone.

To see a reference with a schema of your own, put an introspection result
(`{ "__schema": ... }`) at `schema/<api>.json`, run `pnpm dev`, and do not
commit it.

## The API Explorer

`/explorer/` (`src/pages/explorer.astro`) is [GraphiQL](https://github.com/graphql/graphiql)
against the Management and Commerce APIs in production, in React through
`@astrojs/react` - the only page that loads React. Its code is in
`src/components/explorer/`, with the addresses and client ids in `config.js`.

- Before sign-in it shows the public schema, `schema/<api>.json`. After sign-in
  GraphiQL reads the live schema from the API.
- Sign-in is Kaizen auth's authorization code flow with PKCE, with no library
  (`kaizenAuth.js`). The access token lives in the tab's `sessionStorage`, with
  no refresh token. The Kaizen auth app is a User Agent app with PKCE, and
  `https://docs.ktckts.com/explorer/` as its redirect and post-logout URI.
- On the Commerce API, a box office user can act for a customer
  (`actAsCustomer.js`): the accounts host's staff exchange, as the `kaizen-docs`
  client, for a 15-minute token of that customer on one channel.
- The tabs and the history are in `localStorage`, apart for each API.

## Deploying

Cloudflare Workers Builds builds and deploys every push to `main`. The build
command lives in the Cloudflare dashboard, not in this repository, so a change
of toolchain here needs the command changed there to match.

`wrangler.toml` points Cloudflare at `dist/` and holds the `docs.ktckts.com`
custom domain.
