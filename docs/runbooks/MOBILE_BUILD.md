---
type: runbook
status: draft
tags: [runbook, area/mobile]
---

# Mobile build and run

Decisions: [[ADR-0030-mobile-app-foundation|ADR-0030]], [[ADR-0001-mobile-react-native-expo|ADR-0001]], [[ADR-0034-ios-first-zero-cost-device-gate|ADR-0034]] · Facts: [[R-eas-json-profiles]], [[R-sentry-react-native-expo]], [[R-google-signin-v16]], [[R-expo-apple-authentication]]

## Settings

- Local: copy `apps/mobile/.env.example` to `apps/mobile/.env` (Expo reads `.env` from the app folder, not the repo root). Set `EXPO_PUBLIC_API_URL`:
  - Android emulator: `http://10.0.2.2:3000`
  - Real phone on the same Wi-Fi: `http://<LAN IP of the computer>:3000`
  - iOS simulator or the browser preview: `http://localhost:3000`
- `EXPO_PUBLIC_*` values end up inside the app: no secrets. `SENTRY_AUTH_TOKEN` is the only secret and goes into EAS secrets, never a file in the repo ([[SECRETS]]).
- Preview and production builds read the same names from **EAS environment variables** (`environment` in `eas.json`). Create them once per environment (check `eas env:create --help` for the current flags): `EXPO_PUBLIC_API_URL` (the real https address), `EXPO_PUBLIC_PORTAL_URL` (the portal's https address: terms and privacy links; empty hides them), `EXPO_PUBLIC_SENTRY_DSN`, `EXPO_PUBLIC_IOS_STORE_URL`, `EXPO_PUBLIC_ANDROID_STORE_URL`, `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`, `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`, and the build-time `GOOGLE_IOS_URL_SCHEME`, `SENTRY_ORG`, `SENTRY_PROJECT`, `EAS_PROJECT_ID` (push tokens need it; without it the app skips push) and `GOOGLE_SERVICES_FILE` (an EAS file variable with `google-services.json`, Android push through Firebase).

## Run

1. API: `pnpm dev` (needs port 3000 free). The app needs the API for everything except the Welcome screen.
2. iPhone at zero cost: Expo Go, gate A only ([[EXPO_GO_PREVIEW]], [[ADR-0034-ios-first-zero-cost-device-gate|ADR-0034]]). Native dev build (gate B; iPhone needs the Apple Developer Program, [[R-ios-device-install]]): `pnpm --filter @ongod/mobile android` (Android Studio) or `eas build --profile development --platform android`. Then `pnpm dev:mobile` starts Metro for the dev client.
3. Browser preview of the screens (no Google/Apple, no SecureStore): `pnpm dev:mobile:web`.

## Builds

| Profile       | For                    | Notes                                           |
| ------------- | ---------------------- | ----------------------------------------------- |
| `development` | developers, dev client | internal distribution                           |
| `preview`     | testers                | internal, Android `.apk`, channel `preview`     |
| `production`  | the stores             | store distribution, build number auto-increment |

`eas build --profile <name> --platform <android|ios>`. The version shown to users is `version` in `app.config.ts`; the server's minimum (`min_version_ios` / `min_version_android` in `AppConfig`, [[SPEC#Workflows]] I) is compared with it.

**Every store release** ([[ADR-0132-update-card-and-versions-in-admin|ADR-0132]]):

1. Raise `version` in `app.config.ts` before the build, and commit it.
2. When the release is live in the store, update your own phone and read the number at the bottom of Профайл → Тохиргоо.
3. Type it in the admin, Апп тохиргоо → Шинэчлэлт → "Хамгийн сүүлийн хувилбар". Leave the minimum empty unless old apps really stop working.

## Checks without a phone

- `pnpm --filter @ongod/mobile test` (unit tests), `typecheck`.
- `pnpm --filter @ongod/mobile exec expo export --platform android` (and `ios`): bundles the real native code paths, so a broken native import shows up.
- Screens against the real API in a browser: start the API (`SERVE_STATIC` not needed), Mailpit, and Metro web with `EXPO_PUBLIC_API_URL` set, then `MOBILE_E2E_API_URL=<api> pnpm --filter @ongod/mobile test:e2e`. Each browser context counts as a new device (limit 2), so the specs register their own users. `e2e/app.spec.ts` (the tabs, Player, no-access, Сан, Хадгалсан, Профайл, Тохиргоо) also needs the seeded catalog (`pnpm --filter @ongod/api db:seed`). Metro started with `CI=1` does not watch files: restart it after changing app code, or the browser gets the old bundle. Screenshots go to the ignored `test-results/screens/`; add `UPDATE_SCREENS=1` to refresh the tracked `docs/screens/` ([[ADR-0045-audit-hardening-limits-refresh-jobs-payments|ADR-0045]]).

## Not yet done

- No build has run on a real device or in EAS. Google and Apple sign-in, SecureStore, the keyboard and the Sentry plugin are untested on hardware ([[open-questions]] #12).
- Video ([[ADR-0038-video-episodes-bunny-stream|ADR-0038]]) added two native modules, `expo-video` (plugin: background playback on, picture in picture off) and `expo-screen-orientation` (iOS starts portrait). A dev build made before 2026-10-18 does not contain them: build again before the video rows of [[DEVICE_SMOKE]].
- Push ([[ADR-0055-push-token-registration|ADR-0055]]) added `expo-notifications`: build again. Delivery needs the EAS project, a Firebase project with an FCM v1 key in EAS credentials (Android) and an APNs key (iOS, paid Apple Developer Program); these steps are TO-VERIFY ([[R-expo-notifications-sdk57]]).
- Google Cloud console and Apple developer setup (client IDs, signing fingerprints, Sign in with Apple identifier) are the owner's steps; none are recorded as verified.
