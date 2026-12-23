---
id: ADR-0125
title: 'Payments: if Wire refuses expires_at, create the checkout without it'
status: accepted
date: '2026-12-21'
tags: [adr, area/api, area/payments]
---

## Context

[[ADR-0119-payment-page-time-limit|ADR-0119]] sends Wire `expires_at` (our 15-minute deadline) when a subscription checkout is made. Gift checkouts do not send it (gifts keep 7 days).

On 2026-12-21 Ganaa tested on the iPhone: "Эрх бэлэглэх" (gift) opened QPay, but "Эрх авах" (normal purchase) showed "Үйлчилгээ түр ажиллахгүй байна." (our 503 when the Wire call fails). Both flows make the same Wire calls with the same key; the only difference in the request is `expires_at`. So the top suspect is that the live Wire account refuses `expires_at` (the field is not in the SDK's types, see [[R-wire-qpay-gateway]]). ASSUMPTION until the server log (`wire checkout could not be created`) shows Wire's error text.

## Decision

1. `createCheckout` tries the payment intent **with** `expires_at` first.
2. If Wire refuses it, it logs a warning (`wire refused expires_at; retrying without it`) and tries **once more without** `expires_at`, with new idempotency keys (`pi-<id>-noexp`, `cs-<id>-noexp`), because Wire refuses a reused key with a different body.
3. Without `expires_at` Wire's default lifetime (1 hour) applies to the QPay invoice. Our own 15-minute limit is unchanged: the request still expires on our side, the pay page still counts down, and a late payment is still granted ([[ADR-0047-wire-payment-sync-window|ADR-0047]]).
4. A checkout made without a deadline (gifts) is not retried: there is nothing to drop.

## Consequences

- A purchase no longer fails because of `expires_at`.
- If the fallback runs, the QPay invoice can stay payable for up to 1 hour after our page shows "Төлбөрийн хугацаа дууслаа". Such a payment is granted, as before ADR-0119.
- A network failure on the first try also triggers the fallback, which can leave one extra unpaid intent on Wire; it expires by itself after 1 hour.
- Tests: `test/wire-operators.test.ts` (fallback, no fallback when accepted, no retry without a deadline).
