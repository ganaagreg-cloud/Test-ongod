---
id: ADR-0111
title: 'Password fields get a show/hide eye button, hidden by default'
status: accepted
date: '2026-12-07'
tags: [adr, area/mobile, store/google]
---

## Context

The Google Play closed-test feedback report (paid tester service, 2026-12) found no bugs but noted that password fields have no way to see what was typed. Mistyped passwords on a phone keyboard lead to failed logins. Ganaa wants the change made before applying for Play production access, so the questionnaire can truthfully list it.

## Decision

1. The shared `Input` (`apps/mobile/src/ui/Input.tsx`) adds an eye button on the right of every field with `secureTextEntry`. It covers all password fields at once: login, register (both), reset password, complete profile, device limit, change email, change password.
2. The field always starts hidden; each field has its own toggle; the state is not saved.
3. Icons: `eye` (show) and a new `eyeOff` (hide) in `packages/tokens`. Screen-reader names come from `mn.common.showPassword` / `mn.common.hidePassword`. The button is a 44 pt touch target.
4. Google Sign-in (also in the report) is **not** built: it is outside the brief's login scope and unpaid. Listed as later.

## Consequences

- Needs a new Android (and iOS) build to reach users.
- No API or server change.
