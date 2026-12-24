---
id: ADR-0130
title: 'The admin sets an announcement on Нүүр and the contact details'
status: accepted
date: '2026-12-24'
tags: [adr, area/admin, area/api, area/mobile, area/portal]
---

## Context

Ganaa asked for two more things on "Апп тохиргоо" ([[ADR-0129-admin-app-settings|ADR-0129]], [[changes]]): an announcement and contact links. Until now the only contact was the server setting `SUPPORT_EMAIL`.

## Decision

1. Two new tabs, Мэдэгдэл and Холбоо барих. Storage is again `AppConfig` (`site_announcement`, `site_contacts`): **no migration**.
2. One announcement at a time: title (80), text (500), an optional last day. It is a card above everything else on Нүүр until it ends, is removed, or the member closes it on that phone. New words get a new id, so it shows again; a new end date alone does not.
3. "Push" is a choice at each save, with a confirmation. A job (`push.broadcast`) gives every active signed-in member, with or without access, a bell entry ([[ADR-0099-notification-list-and-help-screen|ADR-0099]]) and a push job, in one transaction. New-episode pushes still go only to members with access ([[ADR-0042-content-organisation-and-publish-push|ADR-0042]]).
4. Contacts: e-mail, phone, Facebook, Instagram; an empty one is not shown. Links must be https on facebook.com / fb.com / fb.me / m.me or instagram.com. The e-mail replaces `SUPPORT_EMAIL` in `/v1/app-config`; empty = `SUPPORT_EMAIL`.
5. The announcement and the other contacts are in the public `GET /v1/site-content`. The announcement is therefore readable without signing in.

## Consequences

- Server deploy: the admin tabs, the website contacts, the e-mail everywhere (installed apps too), and the push with its bell entry in installed apps.
- New app build: the card on Нүүр; phone, Facebook and Instagram in Тусламж.
- The server cannot check the wording: the page tells the admin to keep prices and payment out of the announcement ([[ADR-0044-free-items-and-activate-message-in-app|ADR-0044]]).
- Not built: an editable greeting and a maintenance message.
