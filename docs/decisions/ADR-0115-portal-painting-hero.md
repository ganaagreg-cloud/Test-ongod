---
id: ADR-0115
title: "Website built around the client's painting"
status: accepted
date: '2026-12-16'
supersedes: ['ADR-0114 (only item 3: the plain white hero and the green plan heads)']
tags: [adr, area/portal, area/design]
---

## Context

Ganaa called the plain white website "AI slop" on 2026-12-16 and asked for a better design based on a web search. Design blogs (opinion, not measured) name the same signs: centred heroes, rows of equal cards, stock or no artwork, and generic copy; they advise real artwork and an off-centre layout ([925studios](https://www.925studios.co/blog/ai-slop-design-tells), [21st.dev](https://21st.dev/blog/website-not-look-ai-generated)). For prices, guides advise showing the saving of a yearly plan as an amount ([HubSpot](https://blog.hubspot.com/marketing/best-practices-pricing-page)).

## Decision

1. The painting from the app's login ([[ADR-0102-day-night-login-portrait-white-admin|ADR-0102]]) is the hero: whole and on the right on wide screens, across the top and fading into the page on phones. It also stands beside `/buy`, `/plans`, `/login` and `/register`.
2. The title is large and left-aligned. Small labels over headings, the facts strip and the three step cards are removed; the steps are a numbered list. The facts strip held two claims the owner never confirmed (weekly episodes, 40+ minutes).
3. Plans sit on a brand-green band. A plan that costs less than buying the one-month plan that many times is filled in and shows the saving. What a plan includes is listed once, not per plan.
4. The price per month now divides by whole months (a year = 12), not by 30-day periods: 100,000 instead of 98,600 for the yearly plan.

## Consequences

- **Rights:** the client must confirm they may use the signed painting on the website too. Still open from ADR-0102.
- The picture adds about 270 KB to the first visit.
