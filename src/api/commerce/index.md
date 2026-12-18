---
title: Commerce API
description: The GraphQL API for a club's customers - their account, their tickets, and the club's look.
prev:
  link: /api/management/
  label: Management API
banner:
  content: The APIs and kz are in <strong>beta</strong> and can change without notice. To join, read <a href="/api/join-the-beta/">Join the beta</a>.
---

:::caution[Beta]
The Management API, the Commerce API and kz are in beta. They work in production, but they can change without notice, and a change can break software that uses them. To use them, [join the beta](/api/join-the-beta/).
:::

The Commerce API is the GraphQL API for a club's customers: who they are, the tickets, season tickets and memberships they hold, and the club's name, logo and look. The Kaizen Wallet SDK in a club's app uses it, and so does the box office. Every request is an HTTP `POST` of a GraphQL document to one address:

```
https://api.ktckts.com/commerce
```

```bash
curl https://api.ktckts.com/commerce \
  -H "X-Channel-Id: $CHANNEL_ID" \
  -H "Content-Type: application/json" \
  -d '{ "query": "query { metadata { version } }" }'
```

## The channel

One address serves every club, so each request names its channel - the club's website, its box office, or another of its places to sell - in the `X-Channel-Id` header. A request with a customer's token, or with no token, needs it. A box office user's request without it uses the default box office channel of their organisation.

Where a club does not have the Kaizen Wallet, the API answers a customer's request, and a request with no token, with `404`, as if it did not exist.

## Signing in

A request carries one access token in its `Authorization` header, of one of two kinds:

- **A customer's token.** The customer signs in to the club through Kaizen's customer sign-in at `accounts.ktckts.com`, and the token acts as them, on the one channel that issued it. The Kaizen Wallet SDK does this for a club's app; its guide is not published yet.
- **A box office user's token.** It is the token the [Management API](/api/management/) takes, and acts as the user, on any channel of an organisation they may act as. A box office user can also act for a customer: they exchange their token at `accounts.ktckts.com` for a short-lived token of that customer, as the box office does when it sells to them.

Without a token, only `metadata` answers.

## Groups

As in the Management API, every query and mutation sits in a group, so a document names the group first:

```graphql
query {
  accounts {
    currentCustomer { id fullName }
  }
}
```

- `metadata` - facts about the API, such as its version.
- `organisations` - the club and its channels: name, logo, look and languages.
- `accounts` - the customers: the signed-in one, their app devices, and for a box office user, any customer of the club.
- `orders` - the signed-in customer's tickets, season tickets and memberships.

**Operations** lists each query and mutation under its group, and **Types** every type they use.

## Paging

A query that lists returns a page: its `edges`, each with a `node`, and its `pageInfo`. `first` sets the page size, and `after` takes the `pageInfo.endCursor` of the page before to fetch the next one, while `pageInfo.hasNextPage` is true. `totalCount` counts every item, not just the page.

## Rate limits

Each user your software signs in as has a budget of requests and cost a minute. Every response says what is left, and a request over the budget gets 429 with `Retry-After`. See [Rate limits](/api/rate-limits/).

## Try it

The [API Explorer](/explorer/) shows this API's schema, and writes queries with it. Running queries against production is for beta members.
