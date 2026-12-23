---
id: ADR-0127
title: 'A renewal can be priced in US dollars'
status: accepted
date: '2026-12-23'
tags: [adr, area/api, area/admin]
---

## Context

"Сунгалт, төлбөр" ([[ADR-0120-watch-time-and-running-costs|ADR-0120]]) stored every price in ₮. The client asked on 2026-12-23 for a dollar option: some services bill in USD.

## Decision

1. `Renewal.costUsdCents` (nullable, migration `20261223100000_renewal_usd`). A row has one price: ₮ in `costMnt` or US cents in `costUsdCents`, never both (400); saving one clears the other. Existing rows stay in ₮.
2. The form has "Валют" (₮ / $). The list shows the price in its own currency; the dashboard card adds "≈ ₮" with the owner-set `USD_TO_MNT` rate, not a live one.

## Consequences

- Needs a server deploy (the migration only adds a nullable column).
