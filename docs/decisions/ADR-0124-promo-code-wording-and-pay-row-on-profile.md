---
id: ADR-0124
title: 'Mobile: "Промо код" instead of "Бэлгийн код", and an "Эрх авах" row on Профайл'
status: accepted
date: '2026-12-17'
tags: [adr, area/mobile, area/payments, store/apple]
---

## Context

[[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]] put a code entry in the app while the server switch `inAppPayment` is on: a Профайл row "Бэлгийн код оруулах", the same row on the no-access sheet, and once after a new sign-up the step "Бэлгийн код байгаа юу?". The same field also accepts the free codes an admin makes ([[ADR-0091-admin-issued-gift-codes|ADR-0091]]), but every text speaks of gifts only, so a member holding a promo code does not see that the field is for them.

"Эрх авах" (the QPay pay screen, [[ADR-0076-in-app-payment-with-bank-deeplinks|ADR-0076]]) opens only from the no-access sheet, that is after tapping a paid item. A member who browses only free items never sees a way to pay. Ganaa noticed both on build 15 (2026-12-17) and chose "Промо код" and a permanent pay entry on Профайл.

## Decision

1. **Wording, mobile only.** The code entry is called **"Промо код"**: Профайл row and no-access sheet row "Промо код оруулах", screen title "Промо код", the step after a new sign-up "Промо код байгаа юу?" with a text that names both promo and gift codes and says the code opens the full library. The gift share text points to Профайл → "Промо код оруулах". The behaviour is unchanged: the same field, the same `/v1/gifts/redeem` call, the same 12-character code, the step still once after a new sign-up only.
2. **"Эрх авах" row on Профайл** for a signed-in member **without active access**, opening the existing pay screen. Members with access do not see it (they renew through the same screen from the no-access sheet when access ends).
3. Both exist **only while `inAppPayment` is on** and **only in the `ios-payments` build** ([[ADR-0109-store-build-without-payment-code|ADR-0109]], [[ADR-0113-iphone-qpay-in-app-reviewed-update|ADR-0113]]): the texts stay in `src/inpay/mn.ts`, the only folder allowed payment words. Android and the `production` build are unchanged.
4. **Portal and admin keep "Бэлгийн код"** (no change requested there).
5. This supersedes the **wording** of ADR-0090 items for the Профайл row, the no-access sheet row and the after-sign-up step, and adds the Профайл pay entry. The rest of ADR-0090 stands.

## Alternatives rejected

- "Код идэвхжүүлэх": Ganaa chose "Промо код".
- Rename on portal and admin too: not asked for; the portal's gift pages are about gifts.
- Show the code step once to existing members: not asked for; keeps the one-time mark of ADR-0090 as it is.
- A banner on Нүүр instead of a Профайл row: louder, and a second place Apple's reviewer must be told about; the Профайл row is enough for now.

## Consequences

- A new iPhone build (`ios-payments`, after build 15) is needed; the server needs no change.
- [[APPLE_REVIEW_NOTES]] must name "Промо код оруулах" and the Профайл "Эрх авах" row.
- [[SPEC]] and [[DESIGN]] lines that quote "Бэлгийн код байгаа юу?" / "Бэлгийн код оруулах" for the app change to the new wording and list the Профайл "Эрх авах" row.
- The new Mongolian lines need the owner's read.
- Store risk of in-app payment is unchanged from ADR-0076 / ADR-0113 (accepted by the owner); one more entry to the same pay screen.

## Evidence

- No external fact is new here. Store-policy risk: see ADR-0076 and [[R-apple-external-link-entitlement]].
