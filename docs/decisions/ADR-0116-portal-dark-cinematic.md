---
id: ADR-0116
title: 'Website: dark and cinematic, like the app at night'
status: accepted
date: '2026-12-16'
supersedes:
  ['ADR-0114 (the white and green look of the website)', 'ADR-0115 (only the hero layout)']
tags: [adr, area/portal, area/design]
---

## Context

On 2026-12-16 Ganaa said the website still looked bad after [[ADR-0115-portal-painting-hero|ADR-0115]] and asked for it to look like other good streaming and subscription platforms. The white page read like an ordinary web page: half of the first screen was empty and nothing tied it to the app.

## Decision

1. The website uses the dark forest theme (the `:root` tokens), the same as the app's night look. `data-theme="light"` is no longer set on the site. The `/app/*` pages still turn white with `?theme=day` ([[ADR-0103-legal-pages-follow-day-mode|ADR-0103]]).
2. Landing hero: the client's painting fills the first screen (on the right on wide screens, on top on phones) and the title, a short label, the gold main button and a quiet "Үнэ харах" button sit over its dark side. The painting settles in once (fade and a small zoom); reduce-motion gets a plain fade.
3. Under the hero, four glass tiles say what members get (the same claims as the plan list, no new claims). The three steps are cards with a gold number.
4. Plans sit on a forest glow. The plan that saves money has a gold edge, a "Хэмнэлттэй" badge and the only gold button; the other plans get the quiet button.
5. The header is a sticky glass bar; on the landing page it floats over the painting.
6. Green panels (access card, gift code) keep their light-theme overrides only under `data-theme="light"`.

## Consequences

- Every page of the website turns dark. Pages not checked by eye: Account, Gifts, Legal, Status, Pay.
- No new content claims and no sample episodes: the catalog API needs a login, so a real "new episodes" row needs a public endpoint (not built).
- **Rights:** the client must still confirm the painting may be used on the website (open since ADR-0102).
