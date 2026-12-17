---
id: ADR-0122
title: 'Renewals that are charged automatically roll to the next date by themselves'
status: accepted
date: '2026-12-17'
tags: [adr, area/api, area/admin]
---

## Context

[[ADR-0120-watch-time-and-running-costs|ADR-0120]] added a hand-typed renewals list (VPS, domain) with a "Төлсөн" button that moves the date one period on. On 2026-12-17 Ganaa saw "Сервер · Сар бүр · 60,000₮ · 2028.01.10 · 389 хоног" on the dashboard. The server is monthly, 60,000 ₮, and is taken from the card on the 15th of every month. Two problems:

1. A bill that is charged by itself needs a click every month, or it turns "overdue" although it was paid. Clicking "Төлсөн" too often (or once while the period was still "Жил бүр", the form's default) silently pushes the date a year out.
2. Nothing warns when a monthly bill is dated far beyond one month ahead.

The live entry's stored date cannot be fixed from here (the server is not reachable from the build sandbox), so the owner edits it once in the admin.

## Decision

1. `Renewal.autoPay` (boolean, default false; migration `20261217100000_renewal_auto_pay`). The admin form shows it as "Автоматаар татагддаг" for repeating rows.
2. For an `autoPay` row the API returns the next date: while the stored date's whole Ulaanbaatar day has passed, it steps on by whole periods from the stored date (`nextAutoDue`), so the 15th stays the 15th and the 31st is the month's last day. On the due day itself it still shows that day ("Өнөөдөр татагдана"). Nothing is written on read; editing the row saves the shown date.
3. An `autoPay` row is never "overdue"; inside its reminder window it shows "N хоногийн дараа татагдана" and the dashboard warns as before. Its "Төлсөн" button is hidden and the API refuses it (409 `RENEWAL_AUTO_PAY`), because a click would skip a paid month.
4. Days left are whole calendar days to the Ulaanbaatar day start of the date (unchanged formula, now applied to the rolled date). The list is sorted by the shown date.
5. The form warns (does not block) when a repeating row's date is more than one period after today.

## Consequences

- Needs a server deploy (`./scripts/deploy.sh` runs the migration). Existing rows stay manual until the owner ticks the box.
- For the server row: Засах → tick "Автоматаар татагддаг" → date 2027-01-15 → Хадгалах. Then it shows 2027.01.15 and counts down to the 15th each month.
