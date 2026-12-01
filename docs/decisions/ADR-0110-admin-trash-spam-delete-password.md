---
id: ADR-0110
title: 'Admin: a 72-hour trash for episodes, deleting spam accounts, admin password change and reset'
status: accepted
date: '2026-12-01'
tags: [adr, area/backend, area/admin]
---

## Context

The client asked (2026-12-01, relayed by Ganaa) for three things in the admin panel, and Ganaa answered the open questions the same day: (1) the admin can change the own password, and reset it when forgotten; (2) deleting any content (also a published one, with a warning) asks "are you sure", then the item sits in a trash and is removed for good after 72 hours; (3) any admin can delete spam accounts by hand. See [[changes]]. All three are new scope; the price is not quoted.

## Decision

1. **Trash.** `EpisodeStatus` gets `TRASHED`; `Episode` gets `trashedAt`, `trashedFrom` and `trashedById`. `DELETE /v1/admin/episodes/:id` now moves an episode of **any** status to the trash (it was: drafts only, deleted at once). Members only ever see `PUBLISHED`, so a trashed episode disappears for them at once. `POST /v1/admin/episodes/:id/untrash` restores it: a published one comes back published with its date and sends no push; a scheduled one comes back as a draft (its time may have passed). A trashed episode cannot be edited, re-covered, duplicated or published. The admin list hides the trash; it has its own tab "Хогийн сав" with a restore button and the time left. The warning text for a published episode says members stop seeing it at once and what is lost after 72 hours.
2. **Cleanup.** The cron task `purgeTrashedEpisodes` ([[ADR-0010-reliability-jobs-cron-idempotency|ADR-0010]]) removes episodes trashed for `TRASH_KEEP_HOURS` (72, in `packages/shared`), 20 per tick: the row goes (comments, saved items, listening progress, tags and playlist places cascade), the audio, video and cover files are deleted by queued jobs. Idempotent: it only matches a row still `TRASHED` and old enough, so a restore that wins the race keeps the episode. The audit entry `episode.purge` is attributed to the admin who trashed it. **Assumption (not answered by the client):** restoring is possible during the 72 hours, and everything attached goes with the episode afterwards.
3. **Spam accounts.** `DELETE /v1/admin/users/:id`, any admin, audited as `user.delete`: the same deletion as the member's own (personal data anonymised, sessions and devices ended, payment records kept without personal data), inside one transaction with a status precondition. Refused (403) for an admin or owner account and for yourself; an already deleted account answers 204 and changes nothing. **Assumption:** anonymise, not remove completely, so payment records stay consistent.
4. **Admin password.** A page "Нууц үг солих" (user menu) uses `POST /v1/me/change-password` (current password asked, the account's other sessions end). "Нууц үгээ мартсан уу?" on the admin login uses the members' endpoints `/auth/forgot-password` and `/auth/reset-password` (e-mail code, then the new password; all sessions end). Admins have no second factor ([[ADR-0040-admin-password-only-no-totp|ADR-0040]]): the e-mailed code makes the admin's mailbox the recovery factor. The mailbox of every admin and owner account must therefore be protected.

## Consequences

- Migration `20261201100000_episode_trash`; the server needs a deploy and `prisma migrate deploy` (the deploy script does it).
- SPEC edits waiting for approval: section E/G (an episode of any status can be deleted into a 72-hour trash), section H/admin (spam deletion by an admin, admin password change and reset).
- The admin e2e specs that delete a draft keep working (a trashed episode leaves the normal list); they were not run (they need Mailpit).
- Not done: deleting for good from the trash before the 72 hours, trash for series, playlists, categories or tags (the client wrote "every content"; episodes are the content). Ask if she means those too.
