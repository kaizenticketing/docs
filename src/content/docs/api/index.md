---
title: APIs
description: The Management API and the Commerce API - what each is for, where it is, and how to sign in.
banner:
  content: The APIs and kz are in <strong>beta</strong> and can change without notice. To join, read <a href="/api/join-the-beta/">Join the beta</a>.
---

:::caution[Beta]
The Management API, the Commerce API and kz are in beta. They work in production, but they can change without notice, and a change can break software that uses them. To use them, [join the beta](/api/join-the-beta/).
:::

Kaizen Ticketing has two GraphQL APIs. Use the **Management API** to work with a club's data as the club's staff do, and the **Commerce API** to serve a club's customers. Every request to either is an HTTP `POST` of a GraphQL document, and both run in production at `api.ktckts.com`.

## Management API

The API behind the box office: the same queries and mutations, with the same permissions. Your software uses it to read and change the club's catalog, venues, customers and more.

- **Address:** `https://api.ktckts.com/management`
- **Signs in as:** a box office user. Your software gets credentials of its own when you [join the beta](/api/join-the-beta/).

[Read the Management API reference →](/api/management/)

## Commerce API

The API for a club's customers: who they are, the tickets, season tickets and memberships they hold, and the club's name, logo and look. The Kaizen Wallet SDK in a club's app uses it, and so does the box office.

- **Address:** `https://api.ktckts.com/commerce`
- **Signs in as:** a customer, through Kaizen's customer sign-in at `accounts.ktckts.com` - or a box office user, with the token the Management API takes.
- **The channel:** a request names the club's channel in its `X-Channel-Id` header.

[Read the Commerce API reference →](/api/commerce/)

## Both APIs

Both work the same way: every query and mutation sits in a group, and a query that lists returns a page. Each API's overview explains these.

Both have the same [rate limits](/api/rate-limits/): a budget of requests and cost a minute for each user your software signs in as.

The [API Explorer](/explorer/) shows both schemas, and writes queries with them. Running queries against production is for beta members.
