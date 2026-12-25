---
type: spec
tags: [spec]
---

> Brand name: **Зөв үү? Тав уу?** (technical name `zuvuutavuu`, [[ADR-0080-app-name-zuvuutavuu|ADR-0080]]). Older notes and ADRs say "Онгод"; that is the same product.

# Product

Decisions: [[ADR-0038-video-episodes-bunny-stream|ADR-0038]] (replaces [[ADR-0011-audio-first-media-asset|ADR-0011]]) · Home: [[00-Index]]

Paid access to a library of episodes (monthly or yearly plans the owner sets, K), plus free items the owner marks free ([[ADR-0043-allow-free-users-and-free-content|ADR-0043]]). Each episode has one media file: audio over the episode picture, or video (max 720p). Episodes are usually 40 minutes or longer, 1 to 10 a week. The catalog is visible to logged-in users; playback of paid items requires active access, free items do not (free items need a login: [[ADR-0044-free-items-and-activate-message-in-app|ADR-0044]]).

# Surfaces

Decisions: [[ADR-0001-mobile-react-native-expo|ADR-0001]] · [[ADR-0002-api-fastify-prisma-mysql-single-process|ADR-0002]] · [[ADR-0006-manual-bank-transfer-web-only-payments|ADR-0006]] · [[ADR-0014-admin-light-theme|ADR-0014]]

- Mobile app (iOS + Android): sign up, log in, browse, play, save, comment on episodes (L), profile, settings, delete account, push notifications (asked once after sign-in, a switch on Профайл, [[ADR-0055-push-token-registration|ADR-0055]]), a bell on Нүүр with the member's notifications (every push is kept 90 days, [[ADR-0099-notification-list-and-help-screen|ADR-0099]]), Тусламж with the support address, terms and privacy opened inside the app ([[ADR-0093-legal-pages-inside-the-app-logout-on-profile|ADR-0093]]). Playback pauses and cannot start while the screen is recorded or mirrored, and other Android apps may not record its sound ([[ADR-0094-no-sound-in-screen-recordings|ADR-0094]]). **No payment UI while the server switch `inAppPayment` is off** (the default and the store-review setting): then only a plain text telling a user without access to activate their package ([[ADR-0044-free-items-and-activate-message-in-app|ADR-0044]]). **While the switch is on:** "Эрх авах" (QPay; on the no-access sheet and, for a member without access, on Профайл), a "Промо код" field for promo and gift codes (Профайл, the no-access sheet, and once after a new sign-up) and "Эрх бэлэглэх" ([[ADR-0076-in-app-payment-with-bank-deeplinks|ADR-0076]], [[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]], [[ADR-0124-promo-code-wording-and-pay-row-on-profile|ADR-0124]]). Only the iPhone build `ios-payments` contains these screens; it is reviewed with the switch on, and a payment started in the app ends on a page with a button back to the app ([[ADR-0113-iphone-qpay-in-app-reviewed-update|ADR-0113]]).
- Portal (web, mobile-first): sign up, log in, plans, pay with QPay (via Wire, [[ADR-0041-qpay-via-wire-replaces-bank-transfer|ADR-0041]]), gift access (J), subscription status, privacy policy, terms, account deletion page. The apps open app-only copies of privacy and terms (`/app/privacy`, `/app/terms`: no navigation, no payment section, [[ADR-0053-app-only-legal-pages|ADR-0053]]).
- Admin (web): payments (list of all requests, CSV export; [[ADR-0046-remove-bank-transfer-path|ADR-0046]]), plans (Багц, K), gifts (Бэлэг, J, with "Бэлгийн код үүсгэх": one free one-time code at a time, [[ADR-0091-admin-issued-gift-codes|ADR-0091]], [[ADR-0096-one-gift-code-per-request-push-token-limit|ADR-0096]]), comment moderation (L), users, content (Контент), series (Цуврал), playlists (Жагсаалт), categories, tags (Шошго), uploads, Апп тохиргоо (the app's front picture, the Нүүр banner, terms and help text, [[ADR-0129-admin-app-settings|ADR-0129]]; an announcement with an optional push, and the contacts, [[ADR-0130-admin-announcement-and-contacts|ADR-0130]]; the app versions, [[ADR-0132-update-card-and-versions-in-admin|ADR-0132]]), dashboard (with the 10 most viewed and the 10 most commented episodes, [[ADR-0095-dashboard-top-10-viewed-and-commented|ADR-0095]]), audit log ([[ADR-0042-content-organisation-and-publish-push|ADR-0042]]). Roles OWNER and ADMIN. Password login only, no second factor ([[ADR-0040-admin-password-only-no-totp|ADR-0040]]).

# Workflows

Decisions: auth [[ADR-0008-auth-primitives-two-devices|ADR-0008]] · social login [[ADR-0009-social-login-feature-flag|ADR-0009]] · payments [[ADR-0006-manual-bank-transfer-web-only-payments|ADR-0006]], [[ADR-0007-access-model-reference-codes|ADR-0007]], [[ADR-0041-qpay-via-wire-replaces-bank-transfer|ADR-0041]], [[ADR-0046-remove-bank-transfer-path|ADR-0046]] · jobs and cron [[ADR-0010-reliability-jobs-cron-idempotency|ADR-0010]] · media [[ADR-0004-media-bunny-token-auth|ADR-0004]]

A. Register (app or portal): last name, first name, phone (optional, not verified, [[ADR-0100-optional-phone-owner-alert-on-admin-codes-version-0-2-0|ADR-0100]]), email, password (min 8). **No username is asked** ([[ADR-0092-register-in-steps-without-username|ADR-0092]]): the username is the email (the API still accepts an optional one: unique, case-insensitive, 3–30 chars [a-z0-9._] or an email; old usernames keep working). The app asks in three steps (name; email and phone; password twice). A 6-digit code is emailed (10 min expiry, 5 attempts, 60 s resend cooldown). An account cannot log in until its email is confirmed: a login with the right password answers EMAIL_NOT_VERIFIED and the app or portal goes to the code step ([[ADR-0097-email-must-be-verified-to-log-in|ADR-0097]]). A new sign-up with the email of an unverified account replaces that account ([[ADR-0037-unverified-signup-can-be-replaced]]); an unverified sign-up older than 24 hours is deleted by the cron ([[ADR-0098-remove-unverified-signups-after-24-hours|ADR-0098]]). After the right code the app signs the member in without asking for the password again.

B. Login: identifier (username OR email) + password + deviceId. Max 2 devices per user; the 3rd gets DEVICE_LIMIT with the device list, and the user can remove one (password required).

C. Google / Apple (optional, behind feature flag SOCIAL_LOGIN): verify the ID token. Existing identity -> log in. Email belongs to an existing password user -> LINK_REQUIRED (log in with password once, then link). New -> user status PENDING_PROFILE, email marked verified, then the mandatory "complete profile" step: username (prefilled with email), password, last name, first name, phone. Everything else returns PROFILE_INCOMPLETE until this is done. If Google sign-in is offered on iOS, Sign in with Apple must also be offered on iOS.

D. Subscribe (portal only): pick a plan -> Subscription PENDING_PAYMENT with amount and referenceCode (ONG-XXXXX, no ambiguous characters) and a Wire payment intent + hosted QPay checkout; the member is sent to the checkout and comes back to a status page that waits for the payment. A verified payment (Wire webhook, or the status poll) turns the Subscription ACTIVE at once: period as in E, Payment(QPAY), user.accessUntil, email + push, AuditLog; no admin step. Cancelled or failed payment -> CANCELLED. One open request per user. PENDING_PAYMENT expires after 15 minutes: the payment page counts down, the Wire intent (QPay invoice) gets the same deadline, and a request that ran out shows "time is up" with a fresh start at today's price ([[ADR-0119-payment-page-time-limit|ADR-0119]]). Without Wire keys (development) a mock checkout stands in; it is refused in production. There is no bank transfer: the old path ("Төлсөн", receipts, admin approval) was removed. Decisions: [[ADR-0041-qpay-via-wire-replaces-bank-transfer|ADR-0041]], [[ADR-0046-remove-bank-transfer-path|ADR-0046]].

E. Admin access changes: manual grant and revoke only; QPay payments activate by themselves (D). A period starts at max(now, current access end) and ends after the plan's days. Manual grant (gift, store-reviewer demo account): an ACTIVE subscription (plan days or given days), Payment(MANUAL_GRANT, 0), user.accessUntil cache updated, AuditLog; no email or push. Revoke (refund/fraud): ACTIVE -> REVOKED at once, optionally the payments REFUNDED, cache rebuilt, AuditLog. Payments list: all requests, searchable by referenceCode, username, email, phone or name, filtered by status, with history and a CSV export. Each change runs once (status precondition). Decision: [[ADR-0046-remove-bank-transfer-path|ADR-0046]].

F. Access ends: 14 days before -> push + email, once. At expiry -> playback is refused; the app shows the no-access state.

G. Content: an admin creates an episode (title, description, category, cover, one audio or video file via resumable upload; a new file replaces the old one), with an optional scheduled time. Optionally one series (with part number), any playlists and tags, and "Зохиол": the full text of the episode, up to 100,000 characters, read under the player by whoever may play the episode ([[ADR-0131-episode-full-text|ADR-0131]]). Status Draft -> Scheduled -> Published. Media status Uploading -> Processing -> Ready / Failed (reason + retry). Push on publish to users with active access and a non-revoked session (logout clears that device's push token) (now, scheduled, or one combined push for a bulk publish), switchable per item with optional custom text. Admin: filters, bulk actions, preview, duplicate, calendar. An item can be marked free: a free item plays for any logged-in user without active access (login and a registered device still required); a paid item without access shows the activate text ([[ADR-0043-allow-free-users-and-free-content|ADR-0043]], [[ADR-0044-free-items-and-activate-message-in-app|ADR-0044]]). Decision: [[ADR-0042-content-organisation-and-publish-push|ADR-0042]].

H. Account: change password, change email (re-verify), forgot password (email code), delete account (soft delete, revoke sessions, anonymize personal data, keep payment records).

I. App update: the app checks /v1/app-config on start; older than the newest version in its store -> a card on Нүүр with a button to the store that the member can close; below the minimum version -> blocking "update required" screen. Both versions are set per store in the admin ([[ADR-0132-update-card-and-versions-in-admin|ADR-0132]]).

Added 2026-10-28 as paid add-ons ([[changes]]); the details are settled in an ADR each before code:

J. Gift access (portal, and the app while the switch `inAppPayment` is on, "Эрх бэлэглэх", [[ADR-0060-gift-access|ADR-0060]], [[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]]): a verified member pays for a plan through QPay as a gift (`Gift` PENDING_PAYMENT -> PAID); the payment issues a one-time code `XXXX-XXXX-XXXX`, emailed to the buyer and shown under "Миний бэлгүүд". The recipient signs in, enters the code on the portal (or in the app while the switch is on) and gets an ACTIVE subscription like D (period as in E) in one transaction with a status precondition, so a code works once; a wrong, used, expired or voided code gives the same answer; 10 tries per 15 minutes per address. Price and days are copied onto the gift when it is bought. A paid gift not redeemed within 365 days expires (no automatic refund); an admin can void a paid, unredeemed gift (Бэлэг page). An admin can also make a free one-time code (`adminIssued`, 0 ₮, a required note saying who it is for, optional days and validity): one per request, audited, every OWNER is emailed about it (no password or approval is needed to make one), redeemed as a 0 ₮ manual grant, and the Бэлэг page lists every code with who used it and when ([[ADR-0091-admin-issued-gift-codes|ADR-0091]], [[ADR-0096-one-gift-code-per-request-push-token-limit|ADR-0096]]). While the switch is off the apps show nothing about gifts. Assumptions pending [[open-questions]] #29: the recipient needs an account first; 365-day validity; the buyer passes the code on by hand.

K. Plans: the owner adds and edits plans in the admin (name, price, days, on/off), planned: 1 month, 1 year and 2 years (client, 2026-10-29), shown as "1 сар", "1 жил", "2 жил"; changes are audited. A plan switched off is no longer offered but keeps its subscriptions. Renewal stays a manual payment (no automatic charging). The apps never show plan names or prices. No delete: a plan is switched off; its days are fixed once it has subscriptions; the last active plan stays on ([[ADR-0059-admin-plan-editor|ADR-0059]]). Prices still to come ([[open-questions]] #30).

L. Comments ([[ADR-0061-episode-comments|ADR-0061]], mobile app and admin only): signed-in users read the comments of a published episode; posting needs what playing needs (active access, or a free episode) and not being muted. Text only, 1–1000 characters, shown at once, as "Бат Э." (first name and last-name initial). Filter: links and the owner's word list (`COMMENT_BANNED_WORDS`) are refused; 5 comments a minute and 40 a day per user. Report (SPAM, ABUSE, OTHER, once per user; the third report hides the comment until an admin looks), block an author (hides their comments from you; undo on Профайл), edit and delete your own. Admin "Сэтгэгдэл": reported first, Hide, Restore, Dismiss reports, Delete, and mute a user from posting; each audited. `SUPPORT_EMAIL` (published contact the stores require, in `GET /v1/app-config`) shows as a line under the comments when set; a store build needs it ([[ADR-0062-comments-without-contact-gate|ADR-0062]]). Assumptions pending [[open-questions]] #31: who may comment, approval after posting, name format. Store rules: [[R-store-ugc-rules]].

# Data model (Prisma)

Decisions: [[ADR-0007-access-model-reference-codes|ADR-0007]] · [[ADR-0011-audio-first-media-asset|ADR-0011]] · [[ADR-0002-api-fastify-prisma-mysql-single-process|ADR-0002]]

User(id, username uniq lowercase, email uniq lowercase, emailVerifiedAt?, passwordHash?, firstName, lastName, phone, status PENDING_PROFILE|ACTIVE|DISABLED|DELETED, role USER|ADMIN|OWNER, accessUntil?, createdAt, deletedAt?)
AuthIdentity(id, userId, provider GOOGLE|APPLE, providerSubject, email; uniq(provider, providerSubject))
Session(id, userId, deviceId, refreshTokenHash, familyId, expiresAt, revokedAt?, createdAt)
Device(id, userId, deviceId, platform, model?, pushToken?, lastSeenAt; uniq(userId, deviceId))
EmailCode(id, userId, purpose VERIFY|RESET|CHANGE_EMAIL, codeHash, newEmail?, expiresAt, attempts, usedAt?)
Plan(id, name, durationDays, priceMnt, active)
Subscription(id, userId, planId, status PENDING_PAYMENT|PAYMENT_SUBMITTED|ACTIVE|EXPIRED|REJECTED|CANCELLED|REVOKED, referenceCode uniq, amountMnt, payerNote?, transferAt?, proofImagePath?, submittedAt?, startsAt?, endsAt?, decidedById?, decidedAt?, rejectReason?, paymentProvider WIRE|MOCK|NONE, wirePaymentIntentId? uniq, checkoutUrl?, createdAt)
Payment(id, subscriptionId, method BANK_TRANSFER|QPAY|MANUAL_GRANT, amountMnt, providerRef?, status, createdAt)
Gift(id, buyerId, planId, status PENDING_PAYMENT|PAID|REDEEMED|CANCELLED|EXPIRED|VOID, amountMnt, durationDays, code? uniq, paymentProvider, wirePaymentIntentId? uniq, checkoutUrl?, paidAt?, expiresAt?, redeemedById?, redeemedAt?, subscriptionId? uniq, voidedById?, voidReason?, adminIssued (default false), note?, issueKey?, createdAt) ([[ADR-0060-gift-access|ADR-0060]], [[ADR-0091-admin-issued-gift-codes|ADR-0091]])
(Unused since [[ADR-0046-remove-bank-transfer-path|ADR-0046]], kept so an old database still reads, dropped by a later migration: Subscription status PAYMENT_SUBMITTED and REJECTED, payerNote, transferAt, proofImagePath, submittedAt, rejectReason; Payment method BANK_TRANSFER.)
WebhookEvent(id, type, receivedAt) (Wire event ids, so a retried webhook is handled once)
Category(id, name, slug uniq, sortOrder, coverPath?)
Episode(id, categoryId, title, description, coverPath, status DRAFT|SCHEDULED|PUBLISHED|ARCHIVED, scheduledFor?, publishedAt?, seriesId?, seriesPart?, isFree (boolean, default false), notifyOnPublish, pushText?, createdAt)
Series(id, title, slug uniq, description, coverPath?, createdAt) (uniq(seriesId, seriesPart) on Episode)
Playlist(id, title, slug uniq, description?, coverPath?, showOnHome, homeOrder, isFeatured, createdAt) (one built-in isFeatured row, Онцлох, not deletable)
EpisodeScriptPart(episodeId, position, body; pk(episodeId, position)) ("Зохиол", the full text of an episode in parts, [[ADR-0131-episode-full-text|ADR-0131]])
PlaylistItem(playlistId, episodeId, position; pk(playlistId, episodeId))
Tag(id, name, slug uniq)
EpisodeTag(episodeId, tagId; pk(episodeId, tagId))
MediaAsset(id, episodeId, kind AUDIO|VIDEO, provider BUNNY_STORAGE|BUNNY_STREAM, path, status UPLOADING|PROCESSING|READY|FAILED, failReason?, sizeBytes?, durationSec?)
PlaybackProgress(userId, episodeId, positionSec, completed, updatedAt; pk(userId, episodeId))
SavedEpisode(userId, episodeId, createdAt; pk(userId, episodeId))
Notification(id, userId?, title, body, data?, createdAt, readAt?) (one row per member per push, kept 90 days; the bell on Нүүр, [[ADR-0099-notification-list-and-help-screen|ADR-0099]])
Job(id, type, payload text, status QUEUED|RUNNING|DONE|FAILED, attempts, maxAttempts, runAt, lockedAt?, lastError?)
AuditLog(id, actorId, action, targetType, targetId, data, createdAt)
AppConfig(key, value)

# Out of scope (paid add-ons)

Requests: [[changes]]

Offline downloads, social feed, quizzes, live, multiple creators. (Comments moved into scope on 2026-10-28: L.)

# Acceptance tests (must pass before launch)

Tracked in: [[LAUNCH_CHECKLIST]]

- A new episode is playable within minutes and never blocks others.
- Playback starts in < 3 s on mobile data.
- 100 concurrent streams without buffering, server CPU < 70%.
- An upload interrupted at 80% resumes.
- Failed processing shows the reason + retry.
- A link without access or token is refused.
- The 3rd device is refused.
- Expired access stops playback of paid items.
- A backup has been restored once on a clean server.
- Store review: the demo account works, and a build without payment code shows no price, plan name, link or payment button. The `ios-payments` build shows its payment screens to the reviewer ([[ADR-0113-iphone-qpay-in-app-reviewed-update|ADR-0113]]).
