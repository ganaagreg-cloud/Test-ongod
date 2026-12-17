---
id: ADR-0112
title: Block the READ_MEDIA_IMAGES permission on Android
status: accepted
date: '2026-11-28'
tags: [adr, area/mobile]
---

## Context

Play Console asked why the app needs `READ_MEDIA_IMAGES`. The app does not read photos. `expo-screen-capture` adds the permission for screenshot detection, which the app does not use ([[R-google-play-photo-permissions]]).

## Decision

`apps/mobile/app.config.ts` lists `android.permission.READ_MEDIA_IMAGES` in `android.blockedPermissions`. Screen capture blocking ([[ADR-0085-block-screen-capture-in-player|ADR-0085]]) is unaffected.

## Alternatives rejected

- Justify the permission in Play Console: the app has no feature that needs it.
- Remove `expo-screen-capture`: ADR-0085 depends on it.

## Consequences

- A screenshot listener would not fire on Android 13. Adding screenshot detection means revisiting this.
- Needs a new Android build uploaded to Play. A check on an Android 13 device is TO-VERIFY.

## Evidence

- [[R-google-play-photo-permissions]]
