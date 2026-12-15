---
id: ADR-0112
title: 'Real watch time (listening log) on the Profile, and running costs on the admin dashboard'
status: accepted
date: '2026-12-15'
tags: [adr, area/api, area/admin, area/mobile, cost]
---

## Context

Client request (Ganaa, 2026-12-15, paid): (1) average watch time on the mobile Profile; (2) on the admin dashboard: server cost and usage, the Bunny balance (үлдэгдэл) with a low-balance reminder, the domain expiry date with a reminder, and similar renewals.

What existed: `PlaybackProgress` keeps only the **last position** per member and episode (saved every 15 s, [[ADR-0021-catalog-and-playback-rules|ADR-0021]]), so real minutes watched (re-watching, skipping) could not be known. Profile already showed "Сонссон цаг" worked out from those positions ([[ADR-0039-phase-3-before-gate-a|ADR-0039]]).

## Decision

1. **Listening log.** New table `ListenDay (userId, day, seconds)`, one row per member and Ulaanbaatar day (`YYYY-MM-DD` string, portable). `PUT /v1/progress/:episodeId` takes an optional `listenedSec` (0–900): the seconds played since the last accepted save. The server adds it with an atomic increment. Older app builds send nothing and nothing is counted.
2. **The app counts** the forward steps between engine updates while playing, only steps of at most 5 s (a bigger jump is a seek). Seconds of a failed save go with the next one. 2x speed counts media seconds (what was watched), not wall time.
3. **Profile** gets a third number, "Өдөрт дунджаар, мин": `GET /v1/me/stats` now has `listening` (average per day over the last 30 days, or since the first logged day when that is later; plus 7- and 30-day totals). "Сонссон цаг" stays as before so old history is not lost.
4. **Admin `GET /v1/admin/ops`** (any admin, no cache):
   - **Bunny balance**, automatic, from Bunny's billing API ([[R-bunny-billing-api]], VERIFIED) with a new env `BUNNY_ACCOUNT_API_KEY` (a scoped key with Billing.Read only). The answer is kept 10 minutes (1 minute after an error). Days left = balance / this month's average daily charge. ₮ is shown with a fixed rate `USD_TO_MNT` (default 3,600), not a live rate. A warning shows under `BUNNY_LOW_BALANCE_USD` (default 20) or under 14 days left; danger at 0 or under 7 days. A Bunny failure is a card message, never a 5xx.
   - **Server**: CPU load, RAM (Linux MemAvailable) and disk (`OPS_DISK_PATH`, default `/`) read by the API process on the VPS itself. Warning at disk 80%, danger at 90%; RAM warning at 90%.
   - **Renewals**, typed in by hand: new table `Renewal` (name, kind SERVER/DOMAIN/SERVICE/OTHER, cost ₮, period in months or one-time, due date, remind N days before, note). CRUD at `/v1/admin/renewals`, every change audited. "Төлсөн" moves the date one period on, guarded by the expected date so a double click moves it once.
   - **Members' watch time**: listeners and average per listener over 30 days (to check the Bunny cost model's guess of 6 hours per user per month).
   - **Warnings** list, shown as banners on top of the dashboard.
5. The VPS cost and the domain expiry are **manual** on purpose: no API is used for the VPS provider or the .mn registry (ASSUMPTION: none we can rely on). Email reminders are left out: they need the server email working first; a later cron task can send the same warnings to `ALERT_EMAILS`.

## Consequences

- Migration `20261215100000_listen_day_and_renewals` (two new tables, no change to old ones). Needs a server deploy.
- Watch time counts only from the new app build on; the Profile number starts at 0 for everyone. The app part needs a new store build (not made during the Play production review).
- `ListenDay` grows one row per active member per day (small). It is deleted with the user (cascade).
- New env: `BUNNY_ACCOUNT_API_KEY`, `BUNNY_LOW_BALANCE_USD`, `USD_TO_MNT`, `OPS_DISK_PATH` (all optional).
