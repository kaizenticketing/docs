---
title: Management API
description: The GraphQL API behind the box office - its operations and types.
banner:
  content: The APIs and kz are in <strong>beta</strong> and can change without notice. To join, read <a href="/api/join-the-beta/">Join the beta</a>.
---

:::caution[Beta]
The Management API, the Commerce API and kz are in beta. They work in production, but they can change without notice, and a change can break software that uses them. To use them, [join the beta](/api/join-the-beta/).
:::

The Management API is the GraphQL API behind the box office: the same queries and mutations, with the same permissions. Every request is an HTTP `POST` of a GraphQL document to one address:

```
https://api.ktckts.com/management
```

```bash
curl https://api.ktckts.com/management \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "query": "query { version }" }'
```

## Signing in

Every request carries an access token in its `Authorization` header. Your software gets credentials of its own when you [join the beta](/api/join-the-beta/).

## Groups

Every query and mutation sits in a group - catalog, venues, customers and so on - so a document names the group first:

```graphql
query {
  catalog {
    event(first: 10) {
      edges { node { id code name } }
    }
  }
}
```

**Operations** lists each query and mutation under its group, and **Types** every type they use.

## Paging

A query that lists returns a page: its `edges`, each with a `node`, and its `pageInfo`. `first` sets the page size, and `after` takes the `pageInfo.endCursor` of the page before to fetch the next one, while `pageInfo.hasNextPage` is true. `totalCount` counts every item, not just the page.

## Rate limits

Each user your software signs in as has a budget of requests and cost a minute. Every response says what is left, and a request over the budget gets 429 with `Retry-After`. See [Rate limits](/api/rate-limits/).

## Try it

The [API Explorer](/explorer/) shows this API's schema, and writes queries with it. Running queries against production is for beta members.
