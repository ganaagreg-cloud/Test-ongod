---
id: ADR-0117
title: 'Website: polish taken from 21st.dev components, rebuilt in our CSS'
status: accepted
date: '2026-12-17'
supersedes:
  ['ADR-0116 (only the step cards, the feature tiles and the plan list beside the plans heading)']
tags: [adr, area/portal, area/design]
---

## Context

On 2026-12-17 Ganaa asked for buttons, sign-in, cards, text and sections to look like the components on 21st.dev, with one hard rule: the white and green colors and the painting background do not change ([[ADR-0116-portal-painting-background|ADR-0116]]). A clickable mock-up was approved ("this one look more clean"). 21st.dev components are written for Tailwind, shadcn/ui and often framer-motion; the portal uses plain CSS on the tokens, and CLAUDE.md plus `portal-css.test.ts` forbid raw colors and sizes.

## Decision

Copy the look, not the code. Every part is rebuilt in `portal.css` / `ui.css` with token variables; no new library.

1. **Buttons:** main buttons show an arrow on hover (space kept on both sides so the text stays centred; only opacity and transform change).
2. **Header:** on the landing page it stays fixed over the painting and turns solid white with a hairline once scrolled. Portrait phones show one row (no motif, no plans link; the plans are in the page and the footer).
3. **Footer:** name, one line, store badges, and two link columns (Сайт, Тусламж). The /buy, /pay, /status pages keep the small legal footer.
4. **Landing:** title lines rise one after the other; a soft gold light passes over the small label every few seconds; "what members get" are cards with a heading; the three steps are numbered circles joined by a line; each plan card lists what it includes; the money-saving plan is raised with a gold badge and a thin turning light on its edge; the questions open with a round plus; a help box links to /support; a last green call to action with the store badges replaces the old apps panel.
5. **Account pages** (/login, /register, /forgot, /reset, /verify): the form sits in a white card beside the painting; inputs can carry a small icon (`Input` `icon` prop in ui-web).
6. **Codes:** /verify and /reset take the 6-digit code in six boxes (typing moves on, Backspace goes back, paste fills all).
7. **Payment:** /pay shows an order summary (plan, length, amount) before the QPay button; /status draws a green check when access is active. The /buy → login → plans → /pay → QPay → /status flow is unchanged.

Motion: all of it stops under reduce-motion. The check mark and the turning edge light are the two exceptions to "animate only transform and opacity": the check draws its stroke (like the Welcome motif), the edge light is a rotated gradient.

## Consequences

- New Mongolian lines in `mn.ts` (footer headings and tagline, help box, last call to action, code-box labels, "Хугацаа"); the owner should read them.
- e2e: the verify code is now filled through the first box (`1-р орон`).
- Rejected: installing Tailwind + motion to paste components (second styling system, breaks the token rule, every part brings its own colors); glass/3D/shader effects; fake testimonials; Google sign-in buttons (paid add-on, switched off).
