---
id: ADR-0113
title: 'In-app QPay returns on iPhone as a reviewed update; payments started in the app lead back to the app'
status: accepted
date: '2026-12-16'
supersedes:
  [
    'ADR-0109 (only the 3 to 4 month wait, and "no EAS profile sets it")',
    'ADR-0076 and ADR-0090 (only "the switch stays off during store review", for this build)',
  ]
tags: [adr, area/mobile, area/payments, area/portal, store/apple]
---

## Context

[[ADR-0109-store-build-without-payment-code|ADR-0109]] took the payment code out of the store build and planned in-app QPay for 3 to 4 months after launch, as a new version that says so in its review notes. On 2026-12-16 Ganaa chose in-app QPay now, over a website link ([[R-apple-external-link-entitlement]]) and Apple in-app purchase, after being told that it breaks Apple's rules as last read ([[R-apple-no-payment-ui]], [[R-apple-unlock-codes-3-1-1]]) and that Apple may reject or remove the app.

Two faults were found in the existing flow: Wire returned app members to portal pages that need a login, and the pay screen polled `/me`, which never asks Wire, so a late webhook left a paid member waiting.

## Decision

1. EAS profile `ios-payments` = `production` plus `EXPO_PUBLIC_PAYMENTS_CODE=true`. It is for iPhone only. `production` stays without payment code and is what Android uses.
2. The app version is 0.3.0.
3. **Apple is told.** The review notes describe the payment and gift screens, and the server switch `inAppPayment` is **on** while this build is in review, so the reviewer sees what members see.
4. A checkout started by a session on an `ios` or `android` device returns to the portal page `/app/return` (white, no menu, no login) with one button that opens `zuvuutavuu://pay` or `zuvuutavuu://gift`. Checkouts started on the website are unchanged.
5. The pay screen polls `GET /v1/subscriptions/current`, which asks Wire, and shows an unfinished payment when it opens.

## Alternatives rejected

- The account link and Apple in-app purchase: the owner's choice, see Context.
- Keep the switch off during review: it hides a feature from Apple.
- Payment code in `production`: it would reach Android, where the rules are still TO-VERIFY ([[R-google-play-payments]]).

## Consequences

- The owner carries the store risk.
- The same switch also shows gift buying and the gift code field ([[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]]).
- A request first started on the website keeps the website's return page when it is continued in the app.
- `eas update` does not read the `env` of a build profile: an over-the-air update for 0.3.0 on iPhone must set `EXPO_PUBLIC_PAYMENTS_CODE=true` itself, or it removes the payment screens.
- TO-VERIFY: a real payment on an iPhone (bank app opens, the button returns to the app), and the charged amount ([[R-wire-qpay-gateway]]).
