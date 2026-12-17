---
topic: New Google Play personal accounts need a closed test before production
status: VERIFIED
checked: '2026-12-15'
recheck_after: '2027-03-15'
source: 'https://support.google.com/googleplay/android-developer/answer/14151465 (read 2026-12-15); organization exemption, 20-to-12 history and review times: third-party guides, 2026-11-16'
tags: [research, store/google]
---

## Fact

Personal developer accounts created after 2023-11-13 must run a closed test with at least **12 testers for 14 days** before they can apply for production access (the number was 20 in 2023 and reduced to 12 in December 2024, per third-party guides). It applies per app, until that account has production access. **Organization accounts are exempt.** Third-party guides say reviewers in 2026 reject weak tester engagement (testers must really use the app). Allow about 3 weeks from first upload to a live app.

## How it was checked

Google's page, 2026-12-15: personal accounts created after 2023-11-13 need at least 12 testers opted in continuously for the preceding 14 days when applying. A tester who leaves and rejoins starts again. The form asks what changed based on the closed test.

TO-VERIFY: the page does not say whether a new build on the same track affects the 14 days; "no reset" is our reading. The organization exemption, the 20-to-12 history and the 3-week estimate come only from third-party guides.

## Used by

- [[STORE]]
- [[LAUNCH_CHECKLIST]]
