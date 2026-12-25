---
type: design
tags: [design]
---

> Brand name: **Зөв үү? Тав уу?** ([[ADR-0080-app-name-zuvuutavuu|ADR-0080]]); older notes say "Онгод". Colors and layout are unchanged.

# Principles

Decisions: [[ADR-0027-design-v2-aurora-forest-motion|ADR-0027]] · [[ADR-0028-cream-library-and-16x9-artwork|ADR-0028]] (replace [[ADR-0012-design-dark-theme-inspiration-only|ADR-0012]]) · Full v2 spec: [[DESIGN-v2-aurora]] · Mockups: `docs/design/v2-screens/*.dc.html` · Home: [[00-Index]]

Audio and video, calm, premium, Mongolian heritage without kitsch. Main color is Aurora Forest #053931; the whole app reads green, not black. Two surfaces in the app: listening screens are dark forest (Welcome, Home, Player, No-access, Profile), browsing screens are cream (Сан first). The tab bar is always the dark green glass pill. Artwork is the hero; motion is purposeful (springs, staggered entrances) and always respects reduce-motion. At most one gold element per screen region. Generous spacing, large readable text.

# Tokens (packages/tokens)

Decisions: [[ADR-0013-fonts-lora-inter|ADR-0013]] · Facts: [[R-fonts-mongolian-cyrillic]]

Colors: bg #021512; surface #041F1A; surfaceRaised #062A24; surfaceSunken #021512; skeleton #062A24; skeletonShine rgba(243,239,230,0.07); brand #053931 (hero panels, access card, "this week" card); heritage #0B4A3F (selected chip pill, active tab pill); onHeritage #F3EFE6; hairline rgba(243,239,230,0.08); hairlineStrong rgba(243,239,230,0.22); textPrimary #F3EFE6; textSecondary #A9B8B2; textTertiary #7F918B (not allowed on brand or heritage); accent #D4AF6A; accentPressed #B8934F; accentSoft rgba(212,175,106,0.1); onAccent #14110A; glow #2FA88A (ambient aurora blobs only, never text or icons); success #46A758; danger #E5484D; overlay rgba(1,10,8,0.66).

Cream colors (browsing screens, same keys as dark; **white since [[ADR-0101-browsing-screens-white|ADR-0101]]**, the name "cream" stays in code): bg #FFFFFF (white); surface #FFFFFF (card, set apart by the hairline); surfaceRaised #FFFFFF; surfaceSunken #EEF1F0; skeleton #E7EBEA; skeletonShine rgba(255,255,255,0.7); brand #053931; heritage #053931; onHeritage #FFFFFF; hairline rgba(5,57,49,0.12); hairlineStrong rgba(5,57,49,0.22); textPrimary #053931 (ink, 10.9:1); textSecondary #3F5F58 (ink 2, 6.0:1); textTertiary #4D6B64; accent #D4AF6A (a FILL on cream, never text or thin icons); accentText #053931; primary #053931; onPrimary #FFFFFF; accentSoft rgba(5,57,49,0.08); glow #2FA88A; focusRing #053931; overlay rgba(5,57,49,0.45). Status colors on cream = the light-theme values.

Cover families (typographic placeholder covers and the podcaster's template): forest #0D5A4C → #053931 → #03231E, teal #155463 → #0A3540 → #041A20, bronze #4A3818 → #2A1F0D → #140E05, moss #3A5A2A → #1F3A17 → #0D1A09, plum #5A3A4A → #33202B → #170D13.

Typography: display = Lora (serif), only for screen titles, hero titles and episode titles; UI = Inter. Scale: hero 52/58, display 32/38, cardTitle 19/24, h1 24/30, h2 20/26, reading 18/30 (long text only: "Зохиол"), body 16/24, small 14/20, caption 12/16. Never below 12. Hero (Lora 600) is for the Welcome title only. VERIFY that both fonts render Mongolian Cyrillic: render the test string "Өвөг Үүл өөрөө үүрд ӨҮ" and take a screenshot; if a glyph falls back, pick another font and tell me. Web must load the cyrillic-ext subset; Mongolian Ө/Ү are not in the cyrillic subset.

Spacing (4 pt grid): 4, 8, 12, 16, 20, 24, 32, 40, 56. Screen side padding 20.

Radius: small 8, mini 10, card 12, thumb 14, cardLarge 18, category 20, hero 22, sheet 26, pill 999. Cards, tiles, the mini player: cardLarge. Hero carousel and the player picture: hero. Sheets: sheet (top corners).

Artwork: episode pictures are 16:9 (recommend 1280×720). Player, "Дараагийн" and the Home hero show 16:9; list rows show a 4:3 center crop (112×84); the lock screen / now-playing artwork is a center crop of the 16:9 picture. Category cards are 104 pt tall, full width, radius 20, 12 pt apart: the category photo (`coverPath`, about 66% of the width, cover) on the left fades to surface (transparent at 18%, 78% at 46%, solid at 64%), a 3 pt gold strip on the left edge, text from 46% of the width (serif cardTitle 19/24 + "N дугаар" caption), a chevron in a 44 pt hit area. Episodes without a picture show a typographic cover from a cover family.

Elevation: exactly two shadows. floating (tab bar, mini player: y 16, blur 40, black 45%; Android elevation 8) and goldGlow (the main play button: y 8, blur 24, gold 35%). Everything else = a surface color + a hairline.

Glass: tab bar (surfaceRaised at 78%), mini player (82%) and collapsed headers (72%) over `expo-blur` intensity 40. Android has no blur: surfaceRaised at 96%. The tab bar looks the same on every tab, Сан included ([[ADR-0121-browsing-screens-dark-at-night|ADR-0121]]; the brand-green bar over cream is retired).

Motion: springs, not durations. snappy {damping 18, stiffness 260, mass 0.8} for press, toggles, icon bounce, save pop; smooth {damping 26, stiffness 180} for chip pill, segmented thumb, tab pill, carousel, cover zoom; sheet {damping 28, stiffness 220} for sheets. Enter = fade + 16 pt rise, 60 ms stagger, at most 8 staggered items. pressScale 0.96 (0.92 round buttons), iconBounce 1.12, shimmer 1200 ms, hero auto-advance 4800 ms (pauses on touch), ambient loops 12–19 s (Welcome and Player only). Animate only transform and opacity. No user-triggered animation over 700 ms. Reduce-motion: springs 0 ms, ambient and shimmer stop, enter = a plain 150 ms fade. Toasts: at most 2 at once, 8 pt apart, newest on top; the older one at 96% scale and 70% opacity. Haptics (light) on tab change, play/pause, save, chip select; success when access turns active; error on a wrong code. Touch targets >= 44 pt. Contrast: WCAG AA.

Motif: the thin mountain-line SVG, used on empty states, auth screens, the Welcome screen (draws itself in 1.8 s) and the portal header.

# Components

- Button: primary (gold bg, onAccent text, 52 pt tall, radius 999; optional sheen on Welcome only), inverse (cream bg, player only), secondary (hairlineStrong border), ghost (accentSoft bg), destructive (danger outline). Loading and disabled states. Every pressable scales on press.
- Input: 52 pt, surface bg, hairline border, focus = focusRing border (forest ring on cream), error text below in danger.
- ChipRow: pills 36 pt (40 pt in the Library mockup); the selected pill is one sliding shape (heritage on dark, brand on cream).
- Segmented: sliding thumb (textPrimary on the sunken track), 3–4 options.
- CodeInput: 6 boxes over one hidden field; caret blink, pop when filled, success wave, error shake + error haptic.
- EpisodeThumb: 16:9 or 4:3, duration badge bottom-right, progress line at the bottom when started.
- EpisodeRow: 4:3 thumb 112×84, title (2 lines), meta, save icon (pops).
- HeroCarousel: paged, 16:9 artwork, Ken Burns on the active slide, stretching dots, auto every 4.8 s.
- CategoryCard: wide photo left fading into surface, serif name + "N дугаар", chevron; photo zooms 1.08 on press.
- TabBar: always the dark glass pill, 68 pt, inset 16 from the edges and above the safe area, 4 tabs with icon + label, active = sliding heritage pill with a gold hairline and a bouncing icon.
- MiniPlayer: glass, docked 8 pt above the tab bar, cover 40, title, equalizer bars while playing, play/pause, 2 pt progress line.
- Sheet (drag to dismiss past 30% or a fast fling, backdrop fades), Toast (drops from the top, swipe up to dismiss), EmptyState (motif + text + action), Skeleton (gradient shimmer, light and dark; no spinners on lists), NumberTicker, AuroraBackground, MountainLine.

# App screens

Decisions: [[ADR-0006-manual-bank-transfer-web-only-payments|ADR-0006]] (no payment UI) · [[ADR-0011-audio-first-media-asset|ADR-0011]] · [[ADR-0028-cream-library-and-16x9-artwork|ADR-0028]]

Auth (dark): Welcome (aurora background, drifting cover rows, mountain line, hero title, gold "Нэвтрэх" with sheen, "Бүртгүүлэх" secondary), Login, Register (three steps on one screen: name; email and phone; password twice. A step line with dots and "Алхам n/3", a back arrow that goes one step back, no username field, [[ADR-0092-register-in-steps-without-username|ADR-0092]]), Email code (CodeInput + resend countdown; the right code signs the member in; asks iOS for the one-time-code autofill), Complete profile (no username), Forgot password, Device limit (list + remove). Before Welcome, once per phone: three intro pages ([[ADR-0088-mobile-intro-pages|ADR-0088]]). While the switch `inAppPayment` is on, one optional step after a new sign-up: "Промо код байгаа юу?" with "Алгасах" ([[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]], [[ADR-0124-promo-code-wording-and-pay-row-on-profile|ADR-0124]]).

Tabs: Нүүр / Сан / Хадгалсан / Профайл.

- Нүүр (dark; a 16:9 banner under the greeting when the admin set one, `radius.hero`, [[ADR-0129-admin-app-settings|ADR-0129]]; above it the admin's announcement card with a close button, `radius.cardLarge`, [[ADR-0130-admin-announcement-and-contacts|ADR-0130]]; the same card with a "Шинэчлэх" button comes first when a newer version is in the store, [[ADR-0132-update-card-and-versions-in-admin|ADR-0132]]): greeting + bell (top right, a gold dot while a notification is unread; opens "Мэдэгдэл": rows with a dot for unread ones, a "new episode" row opens the Player, [[ADR-0099-notification-list-and-help-screen|ADR-0099]]); HeroCarousel of the latest 3 episodes; "Үргэлжлүүлэх" card with animated progress; "Шинэ" horizontal list; "Сэдвээр сонсох" category cards; "Энэ 7 хоногт" next-release card with countdown; the header collapses into a glass bar after 70 pt of scroll.
- Сан (CREAM): search (forest focus ring), ChipRow, sort Segmented (Шинэ / Хуучин / Урт), 4:3 EpisodeRows, 650 ms skeleton on filter change, infinite scroll.
- Player (dark, opens as a sheet, drag down to close; [[ADR-0049-player-next-episode-and-autoplay|ADR-0049]], order changed by [[ADR-0065-player-next-at-the-bottom|ADR-0065]]): replaces the old Episode detail. Top bar with the chevron-down and the bookmark only, no label. 16:9 media area for audio (the picture) and video (the video, radius hero, fullscreen button; fullscreen turns to landscape), title (display) and one meta line, scrubber with times, one control row (speed chip that cycles 1x/1.25x/1.5x/2x, −15, gold play/pause, +15 (the number is drawn inside the round arrow, [[ADR-0079-player-skip-15-both-ways|ADR-0079]]), sleep timer sheet 15/30/45 min or end of episode; speed and sleep show an active state off their default). When an episode ends with the Player open, a 3-second countdown with "Болих" shows under the controls and starts the next one (audio and video); a sleep timer blocks it, and a next item without access is skipped. The whole page scrolls ([[ADR-0067-player-scrolls-with-mini-bar|ADR-0067]]): once the big controls have scrolled out of view a slim bar (play / pause, the title, a progress line) stays pinned under the top bar; the autoplay countdown scrolls the page back to the top. Below the controls, in the YouTube order: "Тайлбар" as plain text collapsed to 2 lines ("Цааш унших" / "Хураах"); "Зохиол", the full text of the episode, only when it has one: a closed row with "Унших" that opens the text in the `reading` style and closes with "Хураах" at the top or the end; without access the tap opens the no-access sheet ([[ADR-0131-episode-full-text|ADR-0131]]); the "Сэтгэгдэл" card ([[ADR-0061-episode-comments|ADR-0061]], moved into a sheet by [[ADR-0078-player-comments-card-and-sheet|ADR-0078]], which supersedes [[ADR-0066-comments-flat-in-player|ADR-0066]]): one small tappable card with the total and the newest comment on 1 to 2 lines ("Сэтгэгдэл нэмэх..." when there are none), under the same top hairline, and the support line only when a contact is configured ([[ADR-0062-comments-without-contact-gate|ADR-0062]]). Tapping it opens a tall sheet: title with the total and a close button, the comments newest first (name, date, text, a "..." button opening a sheet: Гомдол гаргах / Хэрэглэгчийг хаах, or Засах / Устгах for your own), "Цааш үзэх", and the writing box with "Илгээх" pinned at the bottom, moving up with the keyboard (only when the user may post); then "Дараагийн" last: up to 4 rows (the next item first, then more of the category; 16:9 thumbnail without the title on it, the title and meta beside it) and "Бүгд"; "Дараагийн хэсэг" for the next part of a series; hidden when nothing is next. While the screen is recorded or mirrored the player pauses at once with a toast ("Дэлгэц бичлэг эхэлсэн тул тоглуулалтыг зогсоолоо."), play is refused with the same explanation, and nothing resumes by itself ([[ADR-0094-no-sound-in-screen-recordings|ADR-0094]]).
- Цуврал and Жагсаалт screens (CREAM, [[ADR-0042-content-organisation-and-publish-push|ADR-0042]]): 16:9 cover (`aspect.artwork`, `radius.hero`, `themes.cream.brand` behind it), title, description (`themes.cream.textSecondary`), then the episode list; a series shows "N-р хэсэг" per row. The Player shows "Дараагийн хэсэг" in the "Дараагийн" list when the series has a next part. Tag chips in Сан use the same ChipRow as categories. Нүүр row order: Онцлох, Үргэлжлүүлэх, Энэ 7 хоногт, home playlists, Шинэ, categories; empty rows are dropped.
- Хадгалсан: saved list; empty state = bookmark dropping onto the mountain line.
- Профайл (dark): name, @username, access card (gold sheen, days-left ring, "Идэвхтэй · 2027.10.08 хүртэл" or "Идэвхгүй"), NumberTicker stats (episodes finished, hours), menu: Тохиргоо, Төхөөрөмжүүд, Хаасан хэрэглэгчид, Тусламж (short answers and the support address with "Имэйл бичих"), Үйлчилгээний нөхцөл and Нууцлалын бодлого (both open in a sheet inside the app, [[ADR-0093-legal-pages-inside-the-app-logout-on-profile|ADR-0093]]); the notification switch ends the menu card; under it "Гарах" (secondary button with a "Гарах уу?" confirmation sheet). The username line shows the email for accounts without a username of their own. While the switch `inAppPayment` is on the menu also has "Эрх авах" (only for a member without access), "Промо код оруулах" and "Эрх бэлэглэх" ([[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]], [[ADR-0124-promo-code-wording-and-pay-row-on-profile|ADR-0124]]): the pay screen is one card per plan (name, days, price, the chosen one marked) and one gold "QPay-ээр төлөх" button.
- Тохиргоо: username, phone, email, password change, "Бүртгэл устгах" (destructive, double confirm). "Гарах" is on Профайл, not here.
- No-access state (when playing without access): sheet "Таны эрх идэвхгүй байна" + "Эрхээ шалгах" (refresh) only, then loading, then still-inactive (shake + warning) or active (ring burst + check + "Тоглуулах"). A paid item without access also shows the text "Онгод Premium, та багцаа идэвхжүүлнэ үү" and a blurred cover (blur intensity token; Android: dark veil at the `glass.androidOpacity` token; no lock icon) ([[ADR-0044-free-items-and-activate-message-in-app|ADR-0044]]). NO price, NO link, NO button, NO plan name, NO bank details.
- Update required, Offline/error states.

# Portal screens (web, same tokens as CSS vars)

**Polish since [[ADR-0117-portal-polish-from-21st-dev|ADR-0117]]:** arrow-on-hover main buttons, a fixed landing header that turns solid on scroll, a bigger footer, feature cards, numbered steps joined by a line, plan cards that list what they include (the money-saving plan raised with a gold badge and a turning edge light), round-plus questions with a help box, a last green call to action, account forms in a white card beside the painting, six code boxes, an order summary on /pay and a drawn check on /status. **Painting as the first-screen background since [[ADR-0116-portal-painting-background|ADR-0116]]:** same white and green; the painting fills the landing hero and fades into white behind the title, a sticky glass header, four tiles, step cards, the money-saving plan filled white with a badge. **Built around the client's painting since [[ADR-0115-portal-painting-hero|ADR-0115]]**, on the admin's white and green (`data-theme="light"`, [[ADR-0114-simple-website-payment-link|ADR-0114]]): a large left-aligned title beside the painting (above it on phones), steps as a numbered list, plans on a brand-green band with the money-saving plan filled in. The painting also stands beside `/buy`, `/plans`, `/login` and `/register`. Green panels: the access card and gift codes. `/buy` (login, then only the plans), `/pay` and `/status` have no menu. Where the text below says dark or aurora, this replaces it.

Decisions: [[ADR-0058-portal-design-a-aurora|ADR-0058]] (design A "Aurora", mockup `docs/design/portal-mockups/A-aurora.html`)

Gift access ([[ADR-0060-gift-access|ADR-0060]]): "Эрх бэлэглэх" (plan cards with "Бэлэглэх"), "Миний бэлгүүд" (a card per gift with a status badge; a paid gift shows its code large on a brand panel with a copy button), "Бэлгийн код ашиглах" (one field, then "Эрх идэвхжлээ"); linked from Plans, Миний бүртгэл and the landing page. Admin: Бэлэг (table with every status by default and a status filter, search by code, buyer or recipient, the unredeemed amount, Void with a reason; a button "Бэлгийн код үүсгэх" opens a dialog for one free code: who it is for, plan, optional days and validity, then the code with a copy button; a used code shows a green "Ашигласан" badge with the member and the time, [[ADR-0091-admin-issued-gift-codes|ADR-0091]], [[ADR-0096-one-gift-code-per-request-push-token-limit|ADR-0096]]). Landing (header over a forest aurora hero with tilted typographic covers, motif, label, title in the hero size, two buttons and the price line; facts strip; "Шинээр нэмэгдсэн" sample 16:9 covers; "Гурван алхам"; plan cards; App Store / Google Play badges "Удахгүй"; questions), Register/Login, Email code, Plans (split plan card: forest panel with price and length, list of what it includes, action), Pay (amount + QPay button, then waits for the payment), Status (active: Хүлээгдэж байна → Идэвхжсэн with the end date; otherwise closed + choose a plan), My account (access card with the days-left ring, end date and renew; last request; app badges; Мэдээлэл with "Бүртгэл устгах"), Privacy, Terms, Delete account. Gold: one element per region (main button, motif, small section labels). No width media queries; grids use `auto-fit`.

# Admin screens

Decisions: [[ADR-0014-admin-light-theme|ADR-0014]] · Facts: [[R-admin-light-contrast]]

Light, dense, functional. Багц ([[ADR-0059-admin-plan-editor|ADR-0059]]): table (name, price, days, number of subscriptions, Идэвхтэй/Идэвхгүй badge, Засах) and a dialog with name, price, days (disabled with a hint once the plan has subscriptions) and the active checkbox; no delete. Dashboard ([[ADR-0056-admin-dashboard-overview|ADR-0056]], look redesigned by [[ADR-0123-admin-dashboard-redesign|ADR-0123]]: pale green page, white cards with a soft shadow, the month's income as a brand-green hero with the mountain line, a 30-day income bar chart, four counters with an icon tile and a context line, icon empty states, meters for the server): actions "Шинэ бичлэг" and "Хэрэглэгчид", the month's income first, then cards in an auto-fit grid (Сүүлийн төлбөр, Удахгүй нийтлэгдэх, Файлын асуудал, Эрх нь дуусах гишүүд, Хамгийн их үзэлттэй 10 бичлэг, Хамгийн их сэтгэгдэлтэй 10 бичлэг: ranked rows; views count each member once, [[ADR-0095-dashboard-top-10-viewed-and-commented|ADR-0095]]), rows linking to their item. Payments (list of all requests: table + side panel with history, status filter, CSV export; no queue or receipt panel, [[ADR-0046-remove-bank-transfer-path|ADR-0046]]), Users, Контент (episodes), Цуврал, Жагсаалт, Шошго, Categories, Upload, Audit log. The episode picture field expects 16:9 (recommend 1280×720) and shows a 16:9 preview; the category cover upload uses `coverPath`.

Контент tools ([[ADR-0042-content-organisation-and-publish-push|ADR-0042]]), all through CSS variables:

- Bulk bar (`.admin-bulk`): above the list when at least one row is selected; surface card, `--color-hairline` border, `--radius-card`, `--space-md` padding. Publish and archive ask for confirmation; a failed bulk lists the failing items by title and changes nothing.
- Calendar (`.admin-cal`): month grid with 1px hairline gaps on a hairline background; day cells on `--color-surface`, minimum height two touch targets. Each item is a `ui-badge` chip in its status tone (same tones as the list); clicking opens the episode.
- User page (`.admin-user-page`, [[ADR-0082-admin-user-page-access-clarity|ADR-0082]]): centred, `--layout-overlay-max-width` x 2.4 wide, with a back pill on top (`.admin-back-link`: pill, hairline-strong border, round chevron that slides left and turns `--color-brand` on hover, focus ring; every admin detail page uses it via `BackLink` in `bits.tsx`). Two columns about 40 % / 60 % that stack by wrapping (`.admin-user-split`): left "Бүртгэл" (account status badge, role "Хэрэглэгчийн үүрэг", email badge) and "Эрх" (access badge, "Эрхийн хугацаа дуусах"); right "Эрх олгох" with the plan's list price, the 0₮ charge and a preview of the resulting period. Below, full width: devices (compact rows, outlined danger button `.admin-danger-button`), "Эрхийн түүх" as one row per record (`.admin-sub`: a grid of labelled cells that wraps into a card on a phone), the audit list. Across the whole admin, enabled fields are `--color-surface` with a `--color-hairline-strong` border; disabled ones are flat `--color-surface-sunken` with tertiary text (`.admin-shell .ui-field__input`).
- Media preview: audio or video element with a signed URL on the edit page when the media is READY.
- Tag picker: type to filter, Enter creates a tag.
- Free item ([[ADR-0043-allow-free-users-and-free-content|ADR-0043]]): checkbox "Үнэгүй" on the episode edit page with the hint "Нэвтэрсэн бүх хэрэглэгч сонсож болно"; in the Контент list a `ui-badge` "Үнэгүй" in the info tone. CSS variables only.

Admin shell and density ([[ADR-0050-admin-dense-forest-sidebar|ADR-0050]]): forest `--color-brand` sidebar with a gold active marker and grouped nav; 32 px controls with `radius-small`; one joined counter strip on the dashboard; detail panels are a right slide-over, not a side column.

Контент list ([[ADR-0051-admin-content-list-redesign|ADR-0051]]): status tabs with counts, search + Ангилал always visible and the rest in a collapsible Шүүлтүүр panel with removable chips, state in the URL; 48 px thumbnail with a brand-green fallback tile; dot badges (Ноорог has a gray border); row tools on hover; the bulk bar is fixed to the bottom of the viewport; admin toasts bottom right with an Undo button.

Episode editor ([[ADR-0052-episode-one-page-editor|ADR-0052]], [[ADR-0068-admin-upload-flow-like-creator-platforms|ADR-0068]]): one page for new and existing items. Cover (16:9) and the audio or video drop zone first, then the details; a sticky right panel for publishing with a checklist, the push switch and text (saved with "Хадгалах"), Одоо or Товлох, and a day-chip and time-grid schedule picker. A picked file fills an empty title from its name and starts uploading once there is a category (the last used one is remembered); once a file is in, the drop zone shrinks to a one-line "Файл солих" target. Leaving while uploading or with unsaved edits asks first. "Олон файл" ([[ADR-0070-admin-several-files-at-once|ADR-0070]]): one category, a drop zone for several files, one row per file (icon, name, size, status or progress, "Нээх" to its draft), and "N файл оруулах"; files go one after another, one draft each.

Admin uses the light theme (`themes.light` in packages/tokens; `<html data-theme="light">`). It has the same token keys as the dark theme, so components work in both. The app's cream surface (`themes.cream`) is a separate set.

Light theme colors (contrast ratios against white unless noted):

- bg #FFFFFF (white since [[ADR-0102-day-night-login-portrait-white-admin|ADR-0102]])
- surface #FFFFFF
- surfaceRaised #FFFFFF
- surfaceSunken #F1F4F3 (table header, input bg)
- hairline rgba(20,26,23,0.10)
- textPrimary #141A17 (17.6:1)
- textSecondary #4F5A54 (7.2:1)
- textTertiary #5F6862 (5.2:1 on bg, 4.8:1 on surfaceSunken)
- accent #D4AF6A (backgrounds/highlights only, never text on white)
- accentText #8A6A2B (links/gold text, 5.0:1)
- onAccent #14110A
- primary #1F3B2E (admin primary button bg = heritage)
- onPrimary #FFFFFF (12.2:1)
- success #2E7D43 (5.1:1), danger #C42B31 (5.6:1), warning #8F5B00 (5.7:1), info #2B5FA8 (6.4:1)
- Status badges: background = the same hue at 12% opacity (successBg, dangerBg, warningBg, infoBg), text in the solid color.
- Focus ring: 2px #2B5FA8.

Dark-theme values for the shared keys: primary = accent, onPrimary = onAccent, accentText = accent, warning #E0A43B, info #6EA8FE.

**Day and night (mobile app only, [[ADR-0102-day-night-login-portrait-white-admin|ADR-0102]]).** Night is the dark forest look described above. Day is white with the forest green: every surface white (`surfaceRaised` #F5F8F7, `surfaceSunken` #EEF1F0), text in the forest green (textPrimary #053931, textSecondary #3F5F58), and the gold fills become green (`accent`, `primary` and `accentText` #053931, `onAccent` and `onPrimary` white), so buttons, the play button, progress and dots are green. `onBrandAccent` (gold) stays gold for details on a brand-green panel (access card, hero). At night the browsing screens (Сан, series, playlists) are dark forest like the other tabs, and the tab bar looks the same on every tab in both modes (no green bar over Сан by day) ([[ADR-0121-browsing-screens-dark-at-night|ADR-0121]]). A sun/moon button on Welcome and Профайл switches; the choice is kept on the phone and applies after the interface restarts. The admin has no switch: it is always white and green.

# Do not

- Copy any other app's logo, colors or layout (common patterns such as a floating tab bar are fine).
- Use cream anywhere except the browsing screens and keep the tab bar dark.
- Show prices, plan names, bank details, links to pay, gift codes, or "buy" or "restore purchase" buttons in the apps while the server switch `inAppPayment` is off (the default and the store-review setting). Only the switch turns them on ([[ADR-0076-in-app-payment-with-bank-deeplinks|ADR-0076]], [[ADR-0090-gift-codes-and-gift-buying-in-app-behind-switch|ADR-0090]]).
- Use lock icons per episode.
- Put gold text or thin gold icons on cream.
- Use textTertiary on brand or heritage surfaces.
- Add NativeWind/Tailwind, Skia, Lottie or a bottom-sheet library ([[ADR-0025-ui-component-set|ADR-0025]], [[ADR-0027-design-v2-aurora-forest-motion|ADR-0027]]).
- Build the rejected mockups AltA-\*, AltB-\*, AltC-\*.
