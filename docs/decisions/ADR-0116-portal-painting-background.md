---
id: ADR-0116
title: 'Website: the painting as the background of the first screen'
status: accepted
date: '2026-12-16'
supersedes: ['ADR-0115 (only the hero layout and the step list)']
tags: [adr, area/portal, area/design]
---

## Context

On 2026-12-16 Ganaa said the website still looked bad after [[ADR-0115-portal-painting-hero|ADR-0115]] and asked for it to look like other good streaming and subscription platforms. A dark version was tried and rejected the same evening: "the color shouldnt change and that Background image must be there." Half of the white first screen was empty.

## Decision

1. Colors stay the admin's white and green ([[ADR-0114-simple-website-payment-link|ADR-0114]]).
2. Landing: the client's painting is the background of the first screen (right 70% on wide screens, the top on phones) and fades into white behind the title. A small label, the title, the green main button and a quiet "Үнэ харах" button sit on the white side. The painting settles in once (fade and a small zoom); reduce-motion gets a plain fade.
3. The header is a sticky glass bar; on the landing page it floats over the painting.
4. Under the hero, four tiles say what members get (the same claims as the plan list, nothing new). The three steps are cards.
5. Plans stay on the brand-green band; the money-saving plan is filled white and has a "Хэмнэлттэй" badge, the other plans get the quiet button.
6. Sign-in and plan pages: the painting fades into the page instead of ending in a hard edge.

## Consequences

- No sample episodes: the catalog API needs a login, so a real "new episodes" row needs a public endpoint (not built).
- **Rights:** the client must still confirm the painting may be used on the website (open since ADR-0102).
