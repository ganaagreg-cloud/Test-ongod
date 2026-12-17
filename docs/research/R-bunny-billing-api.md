---
topic: Bunny account billing API (balance and this month's charges)
status: VERIFIED
checked: '2026-12-15'
recheck_after: '2027-03-15'
source: 'https://bunny.net/docs/api-reference/core/billing/get-billing-details (read 2026-12-15)'
tags: [research, area/media, cost]
---

## Fact

- `GET https://api.bunny.net/billing`, header `AccessKey: <account API key>` (a bearer token in `Authorization` also works). A **scoped** API key needs the `Billing.Read` permission. VERIFIED.
- Answer (JSON, USD): `Balance`, `ThisMonthCharges`, `AvailableBalance` (balance plus unexpired coupons), `CouponBalance`, and a breakdown: `MonthlyChargesEUTraffic`, `…USTraffic`, `…ASIATraffic`, `…AFTraffic`, `…SATraffic`, `MonthlyChargesStorage`, `MonthlyChargesTranscribe`, `MonthlyChargesPremiumEncoding`, `MonthlyChargesDrm`, and others (DNS, Optimizer, Shield, scripting, taxes …). VERIFIED.
- This is the **account** API key, not the storage zone password or the Stream library key ([[R-bunny-stream]]).

## Not verified

- What happens to playback when the balance reaches 0 (ASSUMPTION: Bunny suspends the zones after a warning). The dashboard warns well before that.
- The exact scoped-key screen in the Bunny dashboard (named "API keys" in the docs; TO-VERIFY when the key is made).

Used by [[ADR-0120-watch-time-and-running-costs]].
