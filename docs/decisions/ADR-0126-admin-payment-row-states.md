---
id: ADR-0126
title: 'Admin payments list: tell unpaid timed-out requests from ended access, and gifts from free grants'
status: accepted
date: '2026-12-21'
tags: [adr, area/admin, area/payments]
---

## Context

The admin "Төлбөр" page lists every `Subscription` row, which is a payment **request**, not a received payment. The badge showed the stored status as is. On 2026-12-21 Ganaa asked why manual rows say "Идэвхтэй" and why QPay rows made the same day say "Дууссан".

- `EXPIRED` has two meanings: an unpaid `PENDING_PAYMENT` that passed its 15-minute payment time ([[ADR-0119-payment-time-limit|ADR-0119]], cron `expirePendingPayments` and `expireStale`), and paid access whose `endsAt` passed (`expireEndedSubscriptions`). Both read "Дууссан". A request is created before the Wire call, so a failed checkout (503) also leaves a row that turns `EXPIRED` 15 minutes later.
- `paymentProvider = NONE` was labelled "Гараар олгосон", but it also covers a redeemed gift: a bought gift (the gift's price, money came in through QPay on the Gift) and an admin's free gift code (0 ₮).

## Decision

1. The admin shows a derived state (`src/lib/payment-state.ts`): `ACTIVE` → "Эрх идэвхтэй"; `EXPIRED` with `startsAt` → "Эрх дууссан"; `EXPIRED` without `startsAt` (access never granted) → "Төлөгдөөгүй"; `PENDING_PAYMENT` → "Төлбөр хүлээж буй"; `REVOKED` → "Эрх хассан". Used on the payments list, its side panel and the user page history.
2. The method column: `NONE` with 0 ₮ → "Үнэгүй (админ)", `NONE` above 0 ₮ → "Бэлгийн код". QPay stays "QPay".
3. The filter "Дууссан" is renamed "Төлөгдөөгүй ба эрх дууссан"; it still returns both (no API change). The hint above the list says which rows mean money came in and that gift purchases are on the "Бэлэг" page.

## Alternatives rejected

- A new API status or filter to separate the two kinds of EXPIRED: needs an API change and deploy for a label problem; the admin already has `startsAt`.
- Hide unpaid timed-out rows: they are useful to see failed or abandoned checkouts.

## Consequences

Admin-only change, no migration, no app build. Needs the admin deploy.
