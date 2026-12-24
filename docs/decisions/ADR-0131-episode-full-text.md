---
id: ADR-0131
title: 'Зохиол: the full text of an episode, read under the player'
status: accepted
date: '2026-12-24'
tags: [adr, area/api, area/admin, area/mobile]
---

## Context

The client asked on 2026-12-24 for the whole text of an episode under the player, shown and hidden, named "Зохиол". Her episodes are 60 minutes at most: about 9,000-10,000 words, 60,000-75,000 characters (ASSUMPTION: ordinary speaking speed). Transcripts were left out of the first content design ("not now").

## Decision

1. **Limit: 100,000 characters** (`EPISODE_SCRIPT_MAX`), checked by the API and shown as a counter in the admin. The field does not cut a long paste; it says how much to remove.
2. **Storage:** table `EpisodeScriptPart (episodeId, position, body TEXT)`, migration `20261224100000_episode_script`. TEXT holds 65,535 bytes and Cyrillic takes 2 bytes a letter, so one column is too small. The text is cut into parts of 20,000 characters, which keeps the rule of [[ADR-0002-api-fastify-prisma-mysql-single-process|ADR-0002]] (no engine-specific types).
3. **Loading:** `GET /v1/episodes/:id` only says `hasScript`. The text comes from `GET /v1/episodes/:id/script` when the member opens the section, so opening the player does not cost up to 200 KB. No list carries it.
4. **Access:** the text is the paid content in written form, so reading needs what playing needs: a registered device and active access, or a free episode. Otherwise 403 `NO_ACCESS`, and the app opens the no-access sheet.
5. **App:** a closed row "Зохиол" under "Тайлбар", text in a new `reading` style (Inter 18/30), "Хураах" at the top and at the end. The text cannot be selected, and the player already blocks screenshots.
6. The audit log records the new length, not the text. "Хуулбарлах" does not copy it (it belongs to one recording, like the file).

## Alternatives rejected

- **MEDIUMTEXT:** simpler, but MySQL only, against ADR-0002.
- **The text inside the episode detail:** downloads it on every opening of the player, and the detail is visible without access.
- **Following the sound word by word:** needs timings per line; not asked for.

## Consequences

- Needs a server deploy (the migration only adds a table) and, to show in the app, a new EAS build. Installed apps ignore the new field.
- The website has no player, so nothing changes there.
- Found on the way: a partial episode edit blanked the description (adding an episode to a series from the Цуврал page did this). Fixed here.
