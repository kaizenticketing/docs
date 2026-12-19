---
title: Rate limits
description: How much the Management API and the Commerce API take from your software, what they tell it, and what to do when they refuse a request.
banner:
  content: The APIs and kz are in <strong>beta</strong> and can change without notice. To join, read <a href="/api/join-the-beta/">Join the beta</a>.
---

Both APIs limit how much each piece of software can ask for, so that one client cannot slow the platform down for the others. When you [join the beta](/api/join-the-beta/), we agree your software's limits with you.

## What is limited

Your software's limits apply to **each user it signs in as**, not to the software as a whole: two box office users, or two customers, never share a budget. A request with no token counts against the IP address it comes from.

We can also set limits for the users of one organisation, or for one user - on your software only, or on every client they use. Each user still has a budget of their own.

Each user has, a minute:

- **a number of requests**, and
- **a cost** - a request that asks for more fields, and longer lists, costs more.

Queries and mutations have budgets of their own, so a burst of reads does not stop a save. A budget fills again over the minute - you do not have to wait for the minute to end.

### How a request's cost is counted

The cost of a request is worked out from the request itself, before any of it runs:

- Each field you ask for costs **1**.
- A field inside a list costs 1 **for each item the list can return**: the list's `first` argument (or its connection's), else 20. Lists inside lists multiply.

| Request | Cost |
| :--- | ---: |
| `{ metadata { version } }` | 2 |
| `{ events(first: 20) { edges { node { id name } } } }` | 62 |
| The same, with `sessions(first: 10) { edges { node { id } } }` on each event | 502 |

To make a request cost less, ask for fewer fields, or a smaller `first`, and page through the rest.

One request can also be **too deep or too costly on its own**, whatever is left in the budget. Ask for less in one request - a smaller page, fewer nested fields - and page through the rest.

## What every response tells you

A response says what is left of the budget that is nearest to its end:

| Header | Means |
| :--- | :--- |
| `RateLimit-Limit` | The size of the budget, a minute. |
| `RateLimit-Remaining` | What is left of it. |
| `RateLimit-Reset` | The seconds until it is full again. |

Software that sends a lot of requests can slow down as `RateLimit-Remaining` gets near 0, and never be refused.

## When a request is refused

A request over its budget is refused before any of it runs, with the status **429**, a `Retry-After` header in seconds, and the code `RATE_LIMITED`:

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 12
RateLimit-Limit: 5
RateLimit-Remaining: 0
RateLimit-Reset: 60
```

```json
{
  "errors": [
    {
      "message": "The client's budget of mutations is spent - try again in 12 seconds",
      "extensions": { "code": "RATE_LIMITED" }
    }
  ]
}
```

Wait for the seconds `Retry-After` gives, then send the request again. Nothing in a refused request ran, so it is safe to send a mutation again too.

A request too deep or too costly on its own is refused with the status **400** and the code `COMPLEXITY`. Sending it again does not help - make it smaller.

### Batches

A batch - a JSON array of operations in one request - is answered **200**, as some of its operations may have run. Each refused operation has `RATE_LIMITED` in its own `errors`, so send only those again.

## Our own clients

- **kz** waits for `Retry-After` and tries again, up to three times, when the wait is a minute or less. Then it stops with exit code `5`.
- **The Kaizen Mobile SDK** waits and tries again, up to twice for each request, while the fan waits for the screen: all the waits of one refresh of the fan's tickets together are 10 seconds or less. A refresh that a push starts, in the background, does not wait. Then the SDK shows the tickets it has stored, and the next refresh tries again.

## Need more?

If your software needs higher limits, email [kieranbenton@kaizenticketing.com](mailto:kieranbenton@kaizenticketing.com) with what it does and how many requests it sends. We would rather raise a limit than have your software refused.
