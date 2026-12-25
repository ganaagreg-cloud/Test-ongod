---
id: ADR-0132
title: 'An update card on Нүүр, and the app versions set in the admin'
status: accepted
date: '2026-12-25'
tags: [adr, area/api, area/admin, area/mobile]
---

## Context

Ganaa noticed on 2026-12-25 that nothing in the app tells members to update. The blocking screen of [[SPEC#Workflows]] I existed, but its minimum could only be changed in the database, its button only showed when a store address was set at build time, and it could not read a version with two numbers. The App Store shows the app as "1.12", so on such a build it could never have worked. There was no gentle prompt.

## Decision

1. `GET /v1/app-config` also returns `latestVersion` per store. An older app shows a card at the top of Нүүр, "Шинэ хувилбар гарлаа", with "Шинэчлэх" (opens the store page) and a close button. Closed = hidden until the next version.
2. The blocking screen stays for emergencies: an app below `minVersion` cannot be used until updated.
3. Both are set per store in the admin, "Апп тохиргоо" → "Шинэчлэлт" (`PUT /v1/admin/site-content/versions`, audited). "1.12" is accepted; three numbers are stored and sent, because installed apps refuse anything else. The minimum may not be above the newest version, and raising it asks for confirmation. Storage is `AppConfig`: **no migration**.
4. The store addresses are in `packages/shared/src/store-links.ts` (public ids, used by the website too); the build variables only override them.
5. Тохиргоо shows the installed version at the bottom: that is the number to type in the admin.

## Alternatives rejected

- **Comparing build numbers:** always different per build, but neither store shows them to people.
- **Google Play in-app updates / asking the App Store for the newest version:** a native module for one platform, and no control over when the card appears.
- **Blocking on every release:** store-review risk ([[R-store-update-prompts]]) and annoying.

## Consequences

- Every store release needs a higher `version` in `apps/mobile/app.config.ts`. If two releases carry the same number, the card cannot tell them apart.
- The card only exists in builds made after this change. Older installed apps never show it.
- Needs a server deploy and a new store build. After the release is live in a store, the admin types its version; typing it earlier sends people to a store that has no update yet.

## Evidence

[[R-store-update-prompts]]
