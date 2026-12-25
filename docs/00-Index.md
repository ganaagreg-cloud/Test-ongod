---
type: index
updated: 2026-11-14
tags: [index]
---

# Онгод: project home

**Phase:** Build, before the 30% demo
**Next milestone:** 30% milestone, the week-4 Android demo: login, episode list, locked-screen playback, admin upload + approve ([[approvals]]). Gate: iPhone first at zero cost ([[ADR-0034-ios-first-zero-cost-device-gate|ADR-0034]]): gate A in Expo Go runs in parallel with phase 3 ([[ADR-0039-phase-3-before-gate-a|ADR-0039]]); gate B (native build: locked-screen audio) before the demo.

## Specs

- [[SPEC]]: product, workflows, data model, acceptance tests
- Latest audit: [[AUDIT-2026-11-12]] (whole-repo audit) · [[AUDIT-2026-11-02]] (R10–R13 fixes) · [[AUDIT-2026-10-30]] · [[AUDIT-2026-10-27]]
- [[DESIGN]]: tokens, components, screens (v2) · [[DESIGN-v2-aurora]] · mockups `docs/design/v2-screens/` · screenshots `docs/screens/`
- [[glossary]]
- [[open-questions]]
- Client: [[changes]] · [[approvals]] · [[messages]] (project brief: `client/project-brief.md`, added by Ganaa)

## Decisions

| ID       | Note                                                                 | Status                                                                                   |
| -------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| ADR-0001 | [[ADR-0001-mobile-react-native-expo]]                                | accepted                                                                                 |
| ADR-0002 | [[ADR-0002-api-fastify-prisma-mysql-single-process]]                 | accepted                                                                                 |
| ADR-0003 | [[ADR-0003-hosting-itools-node]]                                     | superseded by ADR-0075                                                                   |
| ADR-0004 | [[ADR-0004-media-bunny-token-auth]]                                  | accepted                                                                                 |
| ADR-0005 | [[ADR-0005-bunny-dev-zone-env-switch]]                               | accepted                                                                                 |
| ADR-0006 | [[ADR-0006-manual-bank-transfer-web-only-payments]]                  | accepted (bank part amended by ADR-0041, ADR-0046)                                       |
| ADR-0007 | [[ADR-0007-access-model-reference-codes]]                            | accepted                                                                                 |
| ADR-0008 | [[ADR-0008-auth-primitives-two-devices]]                             | accepted                                                                                 |
| ADR-0009 | [[ADR-0009-social-login-feature-flag]]                               | accepted                                                                                 |
| ADR-0010 | [[ADR-0010-reliability-jobs-cron-idempotency]]                       | accepted (job lock rule amended by ADR-0045)                                             |
| ADR-0011 | [[ADR-0011-audio-first-media-asset]]                                 | superseded by ADR-0038                                                                   |
| ADR-0012 | [[ADR-0012-design-dark-theme-inspiration-only]]                      | accepted                                                                                 |
| ADR-0013 | [[ADR-0013-fonts-lora-inter]]                                        | accepted                                                                                 |
| ADR-0014 | [[ADR-0014-admin-light-theme]]                                       | accepted                                                                                 |
| ADR-0015 | [[ADR-0015-local-first-android-smoke-test]]                          | superseded by ADR-0034                                                                   |
| ADR-0016 | [[ADR-0016-monitoring-logs-alert-emails]]                            | accepted                                                                                 |
| ADR-0017 | [[ADR-0017-toolchain-version-pins]]                                  | accepted (React pin amended by ADR-0048)                                                 |
| ADR-0018 | [[ADR-0018-auth-implementation-details]]                             | accepted (items 5, 8 amended by ADR-0045)                                                |
| ADR-0019 | [[ADR-0019-social-login-implementation]]                             | accepted                                                                                 |
| ADR-0020 | [[ADR-0020-bunny-signed-urls-hs256-no-ip]]                           | accepted                                                                                 |
| ADR-0021 | [[ADR-0021-catalog-and-playback-rules]]                              | accepted                                                                                 |
| ADR-0022 | [[ADR-0022-admin-totp-session-proof]]                                | superseded by ADR-0040                                                                   |
| ADR-0023 | [[ADR-0023-subscription-workflows-implementation]]                   | accepted                                                                                 |
| ADR-0024 | [[ADR-0024-dev-preview-tooling]]                                     | accepted                                                                                 |
| ADR-0025 | [[ADR-0025-ui-component-set]]                                        | accepted                                                                                 |
| ADR-0026 | [[ADR-0026-web-session-cookie-and-portal]]                           | accepted                                                                                 |
| ADR-0027 | [[ADR-0027-design-v2-aurora-forest-motion]]                          | accepted                                                                                 |
| ADR-0028 | [[ADR-0028-cream-library-and-16x9-artwork]]                          | accepted (colours changed to white by ADR-0101)                                          |
| ADR-0029 | [[ADR-0029-admin-app-implementation]]                                | accepted                                                                                 |
| ADR-0030 | [[ADR-0030-mobile-app-foundation]]                                   | accepted                                                                                 |
| ADR-0031 | [[ADR-0031-mobile-ui-kit-v2-implementation]]                         | accepted                                                                                 |
| ADR-0032 | [[ADR-0032-audio-expo-audio-instead-of-track-player]]                | accepted                                                                                 |
| ADR-0033 | [[ADR-0033-expo-go-preview-only]]                                    | accepted (SDK premise amended by ADR-0048)                                               |
| ADR-0034 | [[ADR-0034-ios-first-zero-cost-device-gate]]                         | accepted (SDK premise amended by ADR-0048)                                               |
| ADR-0035 | [[ADR-0035-episode-pictures-16x9-files]]                             | accepted                                                                                 |
| ADR-0036 | [[ADR-0036-ci-github-actions]]                                       | accepted                                                                                 |
| ADR-0037 | [[ADR-0037-unverified-signup-can-be-replaced]]                       | accepted                                                                                 |
| ADR-0038 | [[ADR-0038-video-episodes-bunny-stream]]                             | accepted                                                                                 |
| ADR-0039 | [[ADR-0039-phase-3-before-gate-a]]                                   | accepted                                                                                 |
| ADR-0040 | [[ADR-0040-admin-password-only-no-totp]]                             | accepted                                                                                 |
| ADR-0041 | [[ADR-0041-qpay-via-wire-replaces-bank-transfer]]                    | accepted (old bank requests amended by ADR-0046)                                         |
| ADR-0042 | [[ADR-0042-content-organisation-and-publish-push]]                   | accepted                                                                                 |
| ADR-0043 | [[ADR-0043-allow-free-users-and-free-content]]                       | accepted                                                                                 |
| ADR-0044 | [[ADR-0044-free-items-and-activate-message-in-app]]                  | accepted                                                                                 |
| ADR-0045 | [[ADR-0045-audit-hardening-limits-refresh-jobs-payments]]            | accepted (item 3 by ADR-0047, item 1 refresh by ADR-0054)                                |
| ADR-0046 | [[ADR-0046-remove-bank-transfer-path]]                               | accepted                                                                                 |
| ADR-0047 | [[ADR-0047-wire-payment-sync-window]]                                | accepted                                                                                 |
| ADR-0048 | [[ADR-0048-upgrade-to-expo-sdk-58]]                                  | accepted                                                                                 |
| ADR-0049 | [[ADR-0049-player-next-episode-and-autoplay]]                        | accepted                                                                                 |
| ADR-0050 | [[ADR-0050-admin-dense-forest-sidebar]]                              | accepted                                                                                 |
| ADR-0051 | [[ADR-0051-admin-content-list-redesign]]                             | accepted                                                                                 |
| ADR-0052 | [[ADR-0052-episode-one-page-editor]]                                 | accepted                                                                                 |
| ADR-0053 | [[ADR-0053-app-only-legal-pages]]                                    | accepted (how the app opens the pages: ADR-0093)                                         |
| ADR-0054 | [[ADR-0054-refresh-limit-per-device]]                                | accepted                                                                                 |
| ADR-0055 | [[ADR-0055-push-token-registration]]                                 | accepted                                                                                 |
| ADR-0056 | [[ADR-0056-admin-dashboard-overview]]                                | accepted (top 10 lists added by ADR-0095)                                                |
| ADR-0057 | [[ADR-0057-global-rate-limit-api-only]]                              | accepted                                                                                 |
| ADR-0058 | [[ADR-0058-portal-design-a-aurora]]                                  | accepted                                                                                 |
| ADR-0059 | [[ADR-0059-admin-plan-editor]]                                       | accepted                                                                                 |
| ADR-0060 | [[ADR-0060-gift-access]]                                             | accepted (apps and "portal only" amended by ADR-0090; admin codes ADR-0091)              |
| ADR-0061 | [[ADR-0061-episode-comments]]                                        | accepted                                                                                 |
| ADR-0062 | [[ADR-0062-comments-without-contact-gate]]                           | accepted                                                                                 |
| ADR-0063 | [[ADR-0063-node-22-toolchain]]                                       | accepted                                                                                 |
| ADR-0064 | [[ADR-0064-api-on-node-22]]                                          | accepted                                                                                 |
| ADR-0065 | [[ADR-0065-player-next-at-the-bottom]]                               | accepted                                                                                 |
| ADR-0066 | [[ADR-0066-comments-flat-in-player]]                                 | superseded by ADR-0075                                                                   |
| ADR-0067 | [[ADR-0067-player-scrolls-with-mini-bar]]                            | accepted                                                                                 |
| ADR-0068 | [[ADR-0068-admin-upload-flow-like-creator-platforms]]                | accepted                                                                                 |
| ADR-0069 | [[ADR-0069-cover-from-video-picture]]                                | accepted                                                                                 |
| ADR-0070 | [[ADR-0070-admin-several-files-at-once]]                             | accepted                                                                                 |
| ADR-0071 | [[ADR-0071-audit-2026-10-29-fixes]]                                  | accepted                                                                                 |
| ADR-0072 | [[ADR-0072-payments-off-until-launch]]                               | accepted                                                                                 |
| ADR-0073 | [[ADR-0073-reaudit-2026-10-30-fixes]]                                | accepted                                                                                 |
| ADR-0074 | [[ADR-0074-audit-2026-11-02-fixes]]                                  | accepted                                                                                 |
| ADR-0075 | [[ADR-0075-hosting-own-vps]]                                         | accepted                                                                                 |
| ADR-0076 | [[ADR-0076-in-app-payment-with-bank-deeplinks]]                      | accepted                                                                                 |
| ADR-0077 | [[ADR-0077-free-bunny-encoding-show-wait]]                           | accepted                                                                                 |
| ADR-0078 | [[ADR-0078-player-comments-card-and-sheet]]                          | accepted                                                                                 |
| ADR-0079 | [[ADR-0079-player-skip-15-both-ways]]                                | accepted                                                                                 |
| ADR-0080 | [[ADR-0080-app-name-zuvuutavuu]]                                     | accepted                                                                                 |
| ADR-0081 | [[ADR-0081-store-name-without-question-marks-domain]]                | accepted                                                                                 |
| ADR-0082 | [[ADR-0082-admin-user-page-access-clarity]]                          | accepted                                                                                 |
| ADR-0083 | [[ADR-0083-mobile-qpay-deeplink-test-builds-only]]                   | accepted (item 5 superseded by [[ADR-0104-no-server-gate-for-mobile-payment\|ADR-0101]]) |
| ADR-0084 | [[ADR-0084-wire-operators-empty-means-all]]                          | accepted                                                                                 |
| ADR-0085 | [[ADR-0085-block-screen-capture-in-player]]                          | accepted (item 3 amended by ADR-0094)                                                    |
| ADR-0086 | [[ADR-0086-domain-app-zuwuutawuu-mn]]                                | accepted                                                                                 |
| ADR-0087 | [[ADR-0087-eas-project-id-default]]                                  | accepted                                                                                 |
| ADR-0088 | [[ADR-0088-mobile-intro-pages]]                                      | accepted                                                                                 |
| ADR-0089 | [[ADR-0089-csp-allow-bunny-hosts]]                                   | accepted                                                                                 |
| ADR-0090 | [[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch]]         | accepted (wording in part by ADR-0124)                                                   |
| ADR-0091 | [[ADR-0091-admin-issued-gift-codes]]                                 | accepted (one code per request: ADR-0096)                                                |
| ADR-0092 | [[ADR-0092-register-in-steps-without-username]]                      | accepted                                                                                 |
| ADR-0093 | [[ADR-0093-legal-pages-inside-the-app-logout-on-profile]]            | accepted                                                                                 |
| ADR-0094 | [[ADR-0094-no-sound-in-screen-recordings]]                           | accepted                                                                                 |
| ADR-0095 | [[ADR-0095-dashboard-top-10-viewed-and-commented]]                   | accepted                                                                                 |
| ADR-0096 | [[ADR-0096-one-gift-code-per-request-push-token-limit]]              | accepted                                                                                 |
| ADR-0097 | [[ADR-0097-email-must-be-verified-to-log-in]]                        | accepted                                                                                 |
| ADR-0098 | [[ADR-0098-remove-unverified-signups-after-24-hours]]                | accepted                                                                                 |
| ADR-0099 | [[ADR-0099-notification-list-and-help-screen]]                       | accepted                                                                                 |
| ADR-0100 | [[ADR-0100-optional-phone-owner-alert-on-admin-codes-version-0-2-0]] | accepted                                                                                 |
| ADR-0101 | [[ADR-0101-browsing-screens-white]]                                  | accepted                                                                                 |
| ADR-0102 | [[ADR-0102-day-night-login-portrait-white-admin]]                    | accepted                                                                                 |
| ADR-0103 | [[ADR-0103-legal-pages-follow-day-mode]]                             | accepted                                                                                 |
| ADR-0104 | [[ADR-0104-no-server-gate-for-mobile-payment]]                       | accepted                                                                                 |
| ADR-0105 | [[ADR-0105-admin-idle-logout-30-minutes]]                            | accepted                                                                                 |
| ADR-0106 | [[ADR-0106-client-app-icon-and-legal-texts]]                         | accepted                                                                                 |
| ADR-0107 | [[ADR-0107-gaps-in-client-legal-texts-filled]]                       | accepted                                                                                 |
| ADR-0108 | [[ADR-0108-welcome-title-one-line-client-spelling]]                  | accepted                                                                                 |
| ADR-0109 | [[ADR-0109-store-build-without-payment-code]]                        | accepted                                                                                 |
| ADR-0110 | [[ADR-0110-admin-trash-spam-delete-password]]                        | accepted                                                                                 |
| ADR-0111 | [[ADR-0111-password-show-hide-toggle]]                               | accepted                                                                                 |
| ADR-0112 | [[ADR-0112-block-read-media-images]]                                 | accepted                                                                                 |
| ADR-0113 | [[ADR-0113-iphone-qpay-in-app-reviewed-update]]                      | accepted                                                                                 |
| ADR-0114 | [[ADR-0114-simple-website-payment-link]]                             | accepted                                                                                 |
| ADR-0115 | [[ADR-0115-portal-painting-hero]]                                    | accepted                                                                                 |
| ADR-0116 | [[ADR-0116-portal-painting-background]]                              | accepted                                                                                 |
| ADR-0120 | [[ADR-0120-watch-time-and-running-costs]]                            | accepted                                                                                 |
| ADR-0124 | [[ADR-0124-promo-code-wording-and-pay-row-on-profile]]               | accepted                                                                                 |
| ADR-0131 | [[ADR-0131-episode-full-text]]                                       | accepted                                                                                 |
| ADR-0125 | [[ADR-0125-wire-expiry-fallback]]                                    | accepted                                                                                 |
| ADR-0127 | [[ADR-0127-renewal-price-in-dollars]]                                | accepted                                                                                 |
| ADR-0128 | [[ADR-0128-website-shows-prices-app-takes-payment]]                  | accepted                                                                                 |
| ADR-0129 | [[ADR-0129-admin-app-settings]]                                      | accepted                                                                                 |
| ADR-0130 | [[ADR-0130-admin-announcement-and-contacts]]                         | accepted                                                                                 |
| ADR-0132 | [[ADR-0132-update-card-and-versions-in-admin]]                       | accepted                                                                                 |

## Research

| Note                                  | Status     | Recheck after |
| ------------------------------------- | ---------- | ------------- |
| [[R-account-deletion-stores]]         | TO-VERIFY  | —             |
| [[R-store-ugc-rules]]                 | TO-VERIFY  | 2027-01-26    |
| [[R-admin-light-contrast]]            | VERIFIED   | —             |
| [[R-apple-login-services-4-8]]        | VERIFIED   | 2027-01-06    |
| [[R-apple-id-token-verification]]     | VERIFIED   | 2027-01-06    |
| [[R-apple-no-payment-ui]]             | VERIFIED   | 2027-04-21    |
| [[R-apple-external-link-entitlement]] | VERIFIED   | 2027-02-15    |
| [[R-apple-unlock-codes-3-1-1]]        | VERIFIED   | 2027-02-10    |
| [[R-screen-recording-audio]]          | VERIFIED   | 2027-01-11    |
| [[R-audio-bitrate]]                   | ASSUMPTION | —             |
| [[R-bunny-pricing]]                   | VERIFIED   | 2027-01-06    |
| [[R-bunny-free-encoding-queue]]       | VERIFIED   | 2027-01-27    |
| [[R-bunny-stream]]                    | TO-VERIFY  | 2027-01-16    |
| [[R-bunny-billing-api]]               | VERIFIED   | 2027-03-15    |
| [[R-wire-qpay-gateway]]               | TO-VERIFY  | 2026-11-19    |
| [[R-bunny-token-auth]]                | VERIFIED   | 2027-01-06    |
| [[R-claude-code-commands]]            | VERIFIED   | 2026-12-07    |
| [[R-eas-free-tier]]                   | TO-VERIFY  | —             |
| [[R-eas-json-profiles]]               | VERIFIED   | 2026-12-08    |
| [[R-expo-apple-authentication]]       | TO-VERIFY  | 2026-11-08    |
| [[R-expo-audio-sdk57]]                | VERIFIED   | 2026-12-08    |
| [[R-expo-push-api]]                   | VERIFIED   | 2026-12-07    |
| [[R-expo-notifications-sdk57]]        | VERIFIED   | 2026-12-27    |
| [[R-expo-sdk-57-versions]]            | VERIFIED   | 2026-12-07    |
| [[R-expo-sdk-58-versions]]            | VERIFIED   | 2026-12-23    |
| [[R-expo-video-sdk57]]                | VERIFIED   | 2026-12-17    |
| [[R-fonts-mongolian-cyrillic]]        | VERIFIED   | —             |
| [[R-fontsource-subset-css]]           | VERIFIED   | 2026-12-07    |
| [[R-google-id-token-verification]]    | TO-VERIFY  | 2026-12-07    |
| [[R-github-actions-billing]]          | TO-VERIFY  | 2027-01-15    |
| [[R-google-signin-v16]]               | VERIFIED   | 2026-12-08    |
| [[R-google-play-closed-test]]         | VERIFIED   | 2027-03-15    |
| [[R-google-play-payments]]            | TO-VERIFY  | 2027-02-14    |
| [[R-google-play-target-api]]          | VERIFIED   | 2027-02-14    |
| [[R-google-play-listing-assets]]      | TO-VERIFY  | 2027-02-14    |
| [[R-google-play-photo-permissions]]   | TO-VERIFY  | 2027-02-26    |
| [[R-mongolia-store-payment-rules]]    | TO-VERIFY  | 2026-11-30    |
| [[R-hosting-limits]]                  | SUPERSEDED | —             |
| [[R-node-cve-2026-111497]]            | TO-VERIFY  | 2026-11-16    |
| [[R-ios-device-install]]              | TO-VERIFY  | 2027-01-15    |
| [[R-motion-libs-sdk-57]]              | VERIFIED   | 2026-12-08    |
| [[R-mysql-skip-locked-claim]]         | VERIFIED   | —             |
| [[R-otplib-13-totp]]                  | VERIFIED   | 2026-12-07    |
| [[R-prisma-7-agent-guard]]            | VERIFIED   | 2026-12-07    |
| [[R-sentry-react-native-expo]]        | VERIFIED   | 2026-12-08    |
| [[R-track-player-new-arch]]           | VERIFIED   | —             |
| [[R-tanstack-table-v9]]               | VERIFIED   | 2026-12-08    |
| [[R-tus-js-client-4]]                 | VERIFIED   | 2026-12-08    |
| [[R-typescript-eslint-ts-support]]    | VERIFIED   | 2026-12-07    |

## Latest logs

- [[2026-12-25]]
- [[2026-12-16]]
- [[2026-12-15]]
- [[2026-11-28]]
- [[2026-11-14]]
- [[2026-11-13]]
- [[2026-11-12]]
- [[2026-11-11]]
- [[2026-11-03]]
- [[2026-11-02]]
- [[2026-10-31]]

## Runbooks

- [[DEPLOY]] · [[BUNNY_SWITCH]] · [[MOBILE_BUILD]] · [[EXPO_GO_PREVIEW]] · [[DEVICE_SMOKE]] · [[SECRETS]] · [[STORE]] · [[LAUNCH_CHECKLIST]] (all drafts)
