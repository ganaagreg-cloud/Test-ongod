---
id: ADR-0123
title: 'Admin dashboard redesign: green money hero, 30-day chart, counters with context, icon empty states'
status: accepted
date: '2026-12-17'
tags: [adr, area/admin, area/api, area/design]
---

## Context

On 2026-12-17 Ganaa called the admin dashboard ([[ADR-0056-admin-dashboard-overview|ADR-0056]]) "a joke" and asked to "make it designful" without losing the website's main design. Many cards were empty and showed one faint grey line; the counters were a flat strip; nothing had a picture. The brand rule stands: white and forest green, Lora for numbers and titles, Inter for UI, no dark theme ([[ADR-0116-portal-painting-background|ADR-0116]]).

## Decision

1. Look (admin only, tokens only, no new library): the dashboard page is a pale green (`brand` 4% on surface); cards are white with a brand hairline and one soft brand-tinted shadow (admin dashboard only; the app's two-shadow rule is about the mobile app). Section labels "Гишүүд ба төлбөр", "Агуулга ба оролцоо", "Зардал ба сервер".
2. The month's income is a brand-green hero card (glow corner, mountain line, trend pill against last month, "Төлбөрүүдийг харах"). Beside it a 30-day income bar chart (today in solid brand).
3. Four counters with an icon tile, a context line ("Энэ 7 хоногт N шинэ", "Шалгаж баталгаажуулна уу"), warning tint when pending or expiring is above 0, and a 30-day sign-up sparkline on the new-users counter.
4. Lists get initials avatars, amount in brand green, day-left badges (warning within 7 days), calendar date tiles, rank chips with share bars. Empty cards show an icon circle, readable text and a next step where one exists; "no broken files" is a green check.
5. Costs: Bunny balance with a stacked breakdown bar and legend; CPU, RAM and disk as meters (warning/danger colors at the ADR-0120 thresholds); watch time as three stat boxes.
6. API: `GET /v1/admin/dashboard` adds `daily` (30 Ulaanbaatar days, today last: `revenueMnt`, `payments`, `newUsers`; same money rule as `revenue`). Grouped in code; the data is small.
7. Icons added to `packages/tokens` (wallet, users, clock, calendar, trendUp, trendDown, server, cloud, chart, message). Nothing existing changes.

## Consequences

- Needs a server deploy (API + admin build). No migration.
- Other admin pages keep their look; only the dashboard page has the tinted background.
