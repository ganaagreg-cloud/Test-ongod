---
id: ADR-0129
title: 'The admin changes the app pictures, the terms and the help text ("Апп тохиргоо")'
status: accepted
date: '2026-12-24'
tags: [adr, area/admin, area/api, area/mobile, area/portal]
---

## Context

The client wants to change the app's front picture, the home screen picture, Үйлчилгээний нөхцөл and Тусламж without a developer (relayed by Ganaa, 2026-12-24, [[changes]]). All four were fixed in the code; the help text even needed an app build.

## Decision

1. A new admin page "Апп тохиргоо" with three tabs: Зураг, Үйлчилгээний нөхцөл, Тусламж. Each value can go back to the built-in one.
2. Storage is the existing `AppConfig` table (keys `site_image_front`, `site_image_home`, `site_terms`, `site_help`), so **no migration**. No row = the built-in picture or text. A text is at most 60,000 bytes (the column is TEXT).
3. Pictures go the same way as covers: resized on the server, stored in Bunny by a job (`media.site-image-upload`), signed URLs. `front` is 1080x1528 (Welcome and Login, instead of the painting); `home` is 1280x720 (a banner under the greeting on Нүүр, nothing when empty). If a picture cannot load, the app shows the painting or no banner.
4. The app reads the picture URLs from `GET /v1/app-config`, which its start already waits for. The texts are in the public `GET /v1/site-content`.
5. A text is a list of sections (title, text, "Апп дотор харуулахгүй"). The last flag replaces `payment: true`: the terms' payment sections stay out of the app copy ([[ADR-0053-app-only-legal-pages|ADR-0053]]). The admin is responsible for ticking it on new payment sections; the page says so.
6. The built-in terms and help moved to `packages/shared` (`default-terms`, `default-help`), an exception to "texts live in the app's mn.ts", because the admin form starts from the same text the website and app show. The app must not import `default-terms` (payment wording, [[ADR-0109-store-build-without-payment-code|ADR-0109]]); a test checks it.
7. The website's painting does not change with the front picture ([[ADR-0116-portal-painting-background|ADR-0116]]: it stays).

## Consequences

- Server deploy: the admin page, and the terms and help on the website. The terms inside the app follow at once, because the app opens the website's page.
- New app build: the two pictures and the help text in the app. Older builds keep the painting and the old help text.
- The privacy policy is not editable (not asked). The app icon and the native splash screen are part of the build and cannot be changed from the admin.
