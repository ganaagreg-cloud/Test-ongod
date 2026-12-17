---
id: ADR-0121
title: 'Сан follows day and night with no exceptions: dark at night, white tab bar by day; readable push switch'
status: accepted
date: '2026-12-17'
tags: [adr, area/mobile, area/design]
---

## Context

Ganaa tested the app on an iPhone on 2026-12-17 and sent three screen recordings. At night every tab is dark forest except Сан, which stayed white ([[ADR-0101-browsing-screens-white|ADR-0101]] made the browsing surface white, and [[ADR-0102-day-night-login-portrait-white-admin|ADR-0102]] kept it for night). Ganaa confirmed: make Сан dark at night, and by day keep the tab bar on Сан white like on the other tabs instead of brand green. By day the Профайл "Мэдэгдэл" switch showed as a solid green pill: its knob used `textPrimary`, which is the same forest green as the "on" track by day.

## Decision

1. `src/theme/boot.ts` exports `browsingSurface`: `cream` by day (unchanged look), `dark` by night. Сан and the series/playlist page (`CollectionScreen`) use it instead of a fixed `cream`. By day these pages look as before.
2. The tab bar is the same on every tab, Сан included: white with the green pill by day, dark forest by night. The brand-green bar over Сан (Library.dc.html, DESIGN "Glass") is gone. Ganaa, 2026-12-17: "dark is dark, day is day, no exceptions".
3. The status bar follows the mode on those screens (`modeStatusBar`), instead of forcing dark text on focus and light text on leaving (which left white text on white pages by day).
4. The push switch knob uses `onHeritage` (white by day, paper by night).
5. No token values change; the portal is not affected.

## Consequences

- Needs a new app build (or an EAS Update on the same runtime). Checked by typecheck and the mobile tests, not on a phone.
- Supersedes the night part of [[ADR-0102-day-night-login-portrait-white-admin|ADR-0102]] for the browsing screens; DESIGN.md "Day and night" updated.
