import { z } from 'zod';

/** Dotted numeric version, e.g. "1.4.0". */
export const semverSchema = z.string().regex(/^\d+\.\d+\.\d+$/);

/**
 * GET /v1/app-config. Public, read by the mobile app on start.
 * Must never contain prices, plans or payment details (mobile shows no payment UI).
 */
export const appConfigResponseSchema = z.object({
  minVersion: z.object({ ios: semverSchema, android: semverSchema }),
  /**
   * ADR-0132: the newest version in each store. An older app shows a card it can close. Null = no
   * card. Always three numbers here and in minVersion: installed apps refuse anything else.
   */
  latestVersion: z
    .object({ ios: semverSchema.nullable(), android: semverSchema.nullable() })
    .default({ ios: null, android: null }),
  socialLogin: z.boolean(),
  /** Published contact for the stores' user-content rules (SPEC L). Null = no contact line under the comments (a store build needs one, ADR-0062). */
  // Defaults to null: an answer without it (an older server) must still parse, or the app would
  // ignore the whole config, including the minimum version.
  supportEmail: z.string().nullable().default(null),
  /**
   * The server switch of ADR-0076 / ADR-0090. False (the default, and the store-review setting): the
   * apps show no prices, plan names, gift codes or payment buttons. Only a flag: still no prices here.
   */
  inAppPayment: z.boolean().default(false),
  /**
   * Pictures the admin set in "Апп тохиргоо" (ADR-0129), signed. Null = the built-in painting on
   * Welcome and Login, and no banner on Нүүр. Here, not in /site-content, because the start already
   * waits for this answer.
   */
  frontImageUrl: z.string().nullable().default(null),
  homeImageUrl: z.string().nullable().default(null),
});

export type AppConfigResponse = z.infer<typeof appConfigResponseSchema>;

/** AppConfig table keys. */
export const appConfigKeys = {
  minVersionIos: 'min_version_ios',
  minVersionAndroid: 'min_version_android',
  latestVersionIos: 'latest_version_ios',
  latestVersionAndroid: 'latest_version_android',
  /** ADR-0129: stored picture paths and the texts as JSON. */
  siteImageFront: 'site_image_front',
  siteImageHome: 'site_image_home',
  siteTerms: 'site_terms',
  siteHelp: 'site_help',
  /** ADR-0130, as JSON. */
  siteAnnouncement: 'site_announcement',
  siteContacts: 'site_contacts',
} as const;
