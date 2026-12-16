---
id: ADR-0114
title: 'Website: one payment link, /buy, and the admin white and green look on every page'
status: accepted
date: '2026-12-16'
supersedes: ['ADR-0058 (only the dark look and the aurora hero with its wall of covers)']
tags: [adr, area/portal, area/payments]
---

## Context

On 2026-12-16 Ganaa chose to take payments on the website now and to hold the in-app QPay build ([[ADR-0113-iphone-qpay-in-app-reviewed-update|ADR-0113]]: built, not released). Members need one link that asks them to log in and then shows only the plans, in the admin's white and green look. The same day Ganaa called the dark website design bad and asked for the admin look.

## Decision

1. `/buy` needs a login and shows only the plans. Choosing one opens the QPay checkout.
2. `/buy`, its login, `/pay` and `/status` have no menu.
3. The whole website uses the light theme. The landing hero is plain white. Plan heads, the access card and gift codes stay green panels with light text. The made-up sample episodes are removed and the App Store badge links to the live app. The app-only legal pages still follow the app's day or night mode.
4. On a phone, the page after a successful payment has a button that opens the app.

## Consequences

- The link is for messages outside the app. The app itself still has no link to it ([[R-apple-no-payment-ui]]).
- The website counts as one of a member's two devices ([[ADR-0008-auth-primitives-two-devices|ADR-0008]]): a member with two phones must remove one to log in and pay.
