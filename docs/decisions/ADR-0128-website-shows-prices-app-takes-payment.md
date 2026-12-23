---
id: ADR-0128
title: 'The public website shows prices and sends people to the app to pay'
status: accepted
date: '2026-12-23'
supersedes: ['ADR-0117 (only the buy buttons on the landing and /plans plan cards)']
tags: [adr, area/portal, area/payments]
---

## Context

The client asked on 2026-12-23 (relayed by Ganaa): prices stay visible under "Эрх авах" on the website, no "Сонгох" button; people download the app, pay there and open their access. Google Play is live (listing read 2026-12-23: installable, updated 2026-12-18), so "Удахгүй" is out of date.

## Decision

1. The plan cards on the landing page and `/plans` have no button. Under them: "Гар утасны аппаа татаж, төлбөрөө төлөн эрхээ нээнэ үү." and the App Store and Google Play links. The landing's main button is "Апп татах"; the steps and the payment question say the same.
2. `/buy` ([[ADR-0114-simple-website-payment-link|ADR-0114]]) keeps selling, for a link the owner sends to a member. No public page leads to it (an unfinished or expired payment still does). Gifts stay reachable from Миний бүртгэл and the footer.
3. The Google Play badge is a link.

## Consequences

- **Deploy only when the store apps can take payment.** The `production` build, which Android uses, has no payment screens ([[ADR-0109-store-build-without-payment-code|ADR-0109]]); only `ios-payments` has them. Until then a new member cannot find a way to pay, except through `/buy`.
- [[SPEC]] D ("Subscribe (portal only)") is out of date and waits for Ganaa's approval to edit.
