---
topic: Google Play photo and video permissions, and who adds READ_MEDIA_IMAGES in our build
status: TO-VERIFY
checked: '2026-11-28'
recheck_after: '2027-02-26'
source: 'Play Console declaration text pasted by the owner (2026-11-28); computed locally: node_modules/expo-screen-capture 58.0.6 (AndroidManifest.xml, ScreenCaptureModule.kt, ScreenshotEventEmitter.kt), npx expo config --type introspect'
tags: [research, area/mobile, area/store]
---

## Fact

**Local, checked 2026-11-28:**

- `expo-screen-capture` 58.0.6 declares `READ_MEDIA_IMAGES` (`minSdkVersion` and `maxSdkVersion` 33), used only to listen for screenshots on Android 13.
- Its screenshot listener returns early without the permission. `preventScreenCapture` (`FLAG_SECURE`) does not use it.
- With `android.blockedPermissions`, the introspected manifest marks it `tools:node="remove"`.

**TO-VERIFY (Play policy page not read):** the Console asks apps that declare the permission to justify broad photo access. That a build without it clears the declaration is expected, not confirmed.
