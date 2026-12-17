---
id: ADR-0119
title: 'Payment page time limit: an unpaid plan request closes after 15 minutes'
status: accepted
date: '2026-12-17'
supersedes:
  ['SPEC D "PENDING_PAYMENT expires after 7 days" (plan requests only; gifts keep 7 days)']
tags: [adr, area/payments, area/portal]
---

## Context

Ganaa (2026-12-17): the payment page must have a limit, so nobody sits on it forever without paying. What existed:

- An unpaid plan request (Subscription `PENDING_PAYMENT`) stayed open for **7 days** (SPEC D, cron `expirePendingPayments`). During that time the member could not pick another plan (409 `OPEN_SUBSCRIPTION_EXISTS`), and the request kept its **old amount** even if the plan price was changed in admin.
- We sent Wire no `expires_at`, so Wire's default applied: the payment intent (and its QPay invoice) closes **1 hour** after creation ([[R-wire-qpay-gateway]]). After that the page still showed a "QPay-ээр төлөх" button that led to a dead checkout, for up to 7 days.
- The portal `/pay` page showed no time at all; its status poll gave up after 10 minutes.

Wire's docs (read 2026-12-17, docs.wire.mn/llms-full.txt): a payment intent takes `expires_at` (unix seconds), allowed from 5 minutes to 24 hours ahead (else `400 expires_at_invalid`); an unpaid intent that expires is cancelled by Wire, and Wire closes the operator invoice by then where the operator allows it. If an operator cannot shorten its invoice, it keeps its own lifetime. Not yet seen with our live QPay connector.

## Decision

1. **15 minutes** (`PENDING_PAYMENT_TTL_MINUTES` in packages/shared). Long enough to open a bank app and scan a QR, short enough that a stale price or a forgotten tab does not hang around. Gifts are unchanged (7 days, SPEC J).
2. **Wire gets the same deadline**: `createCheckout` sends `expires_at` = request time + 15 min, so the QPay invoice closes with our page. A late retry (the first Wire call failed) is moved to the earliest time Wire accepts (now + 5.5 min). The SDK's types do not list `expires_at`; the SDK sends every body field as given.
3. **Server expiry**: the cron task and the stale check in `POST /v1/subscriptions` use 15 minutes. `GET /v1/subscriptions/current` also turns a request that is past its time and still unpaid into `EXPIRED` at once (after asking Wire), so the page and the app do not wait for the next cron tick. Status precondition as before.
4. **The API says when**: the subscription DTO has `expiresAt` (ISO time while `PENDING_PAYMENT`, else null). Optional in the schema, so older clients are unaffected.
5. **The page**: `/pay` shows the minutes and seconds left next to the QPay button. When the time is up (countdown at zero, or the server says `EXPIRED` and never granted, or `CANCELLED` after the deadline because Wire closed the intent), it shows "Төлбөрийн хугацаа дууслаа" with a "Дахин эхлэх" button to `/buy`. A new request takes the plan's **current** price.
6. **Money is still safe**: a payment that arrives after the limit (for example an operator that kept its invoice open) is still granted by the webhook, the status poll or the cron sync, as before ([[ADR-0047-wire-payment-sync-window|ADR-0047]]: `EXPIRED` and never granted counts).

## Alternatives rejected

- Keep 7 days and only add a countdown: the checkout is dead after 1 hour anyway, and old prices stay payable.
- 1 hour (Wire's default): long for a page that only needs a QR scan; a price change would still reach people for an hour.
- Cancel the intent ourselves (`POST /v1/payment_intents/{id}/cancel`) at expiry: Wire already cancels it at `expires_at`; an extra call per request adds load and a failure path for no gain.
- A new `expiresAt` column: the deadline is `createdAt` + 15 min, so no migration is needed.

## Consequences

- SPEC D now says 15 minutes for plan requests.
- The cron sync window (ADR-0047, 10 days) is wider than plan requests need; left as is because gifts still use it.
- The mobile app's pay screen has no countdown; its "pay" button simply disappears once the server expires the request.
- To check once live: one real QPay payment, and one request left unpaid for 15 minutes, to see that the QPay invoice really closes (TO-VERIFY with our account).

## Evidence

- API tests: subscriptions, cron, payments, gifts, wire-operators (new: deadline in the DTO, expiry without cron, new request at the new price, `expires_at` sent and clamped).
- Portal e2e `pay-time-limit.spec.ts` (API faked, clock moved).
