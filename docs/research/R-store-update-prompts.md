---
topic: Asking or forcing members to update the app (App Store, Google Play)
status: VERIFIED
checked: '2026-12-25'
recheck_after: '2027-03-25'
source: 'https://developer.apple.com/app-store/review/guidelines/ and https://developer.android.com/guide/playcore/in-app-updates (fetched 2026-12-25)'
tags: [research, store/apple, store/google, area/mobile]
---

## Fact

- **Apple:** no rule found that names update prompts. Guideline 3.2.2(x): "Apps must not force users to rate the app, review the app, download other apps, or other store-related actions in order to access functionality, content, or use of the app." A blocking "update required" screen could be read as a forced store-related action (ASSUMPTION: our reading; Apple does not say so). A card that can be closed forces nothing.
- **Apple 2.3.10:** no names of other mobile platforms in the app. Our texts name no store.
- **Google Play:** documents both kinds itself: "flexible" updates and "immediate" updates, "fullscreen UX flows that require the user to update and restart the app in order to continue using it", best when the update is critical.
- **Version numbers:** Apple refuses a build whose `CFBundleShortVersionString` is not higher than the last approved one (error ITMS-90062, quoted on https://developer.apple.com/forums/thread/133489).

## How it was checked

Fetched the pages above. The last part of the Apple guidelines page (the end of section 5) was not read.

## Used by

- [[ADR-0132-update-card-and-versions-in-admin|ADR-0132]]
