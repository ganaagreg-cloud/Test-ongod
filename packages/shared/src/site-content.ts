import { z } from 'zod';
import { semverSchema } from './app-config';
import { isOlderVersion, parseVersion } from './version';

/**
 * "Апп тохиргоо" (ADR-0129): the pictures and texts of the app the admin changes without a
 * release. Stored in AppConfig; null everywhere means "use the built-in one".
 */

/** `front` = the picture on Welcome and Login (portrait); `home` = the banner on Нүүр (16:9). */
export const siteImageSlots = ['front', 'home'] as const;
export const siteImageSlotSchema = z.enum(siteImageSlots);
export type SiteImageSlot = z.infer<typeof siteImageSlotSchema>;

export const siteTextKinds = ['terms', 'help'] as const;
export const siteTextKindSchema = z.enum(siteTextKinds);
export type SiteTextKind = z.infer<typeof siteTextKindSchema>;

/** One part of a text page. In `text` every line is a paragraph; lines starting "- " are a list. */
export const siteSectionSchema = z.object({
  title: z.string().trim().max(200),
  text: z.string().trim().max(10_000),
  /** Left out inside the apps, e.g. the terms' payment sections (ADR-0053). */
  hideInApp: z.boolean().default(false),
});
export type SiteSection = z.infer<typeof siteSectionSchema>;

/** PUT /v1/admin/site-content/texts/:kind */
export const saveSiteTextRequestSchema = z.object({
  sections: z
    .array(siteSectionSchema.refine((s) => s.title !== '' || s.text !== ''))
    .min(1)
    .max(40),
});
export type SaveSiteTextRequest = z.infer<typeof saveSiteTextRequestSchema>;

export const siteTextSchema = z.object({
  sections: z.array(siteSectionSchema),
  updatedAt: z.iso.datetime(),
});
export type SiteText = z.infer<typeof siteTextSchema>;

/** The card on the app's Нүүр (ADR-0130). A new `id` shows it again to those who closed it. */
export const announcementSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  /** Null = until the admin removes it. */
  endsAt: z.iso.datetime().nullable(),
  updatedAt: z.iso.datetime(),
});
export type Announcement = z.infer<typeof announcementSchema>;

/** PUT /v1/admin/site-content/announcement */
export const saveAnnouncementRequestSchema = z.object({
  title: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(500),
  endsAt: z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value).toISOString())
    .nullable(),
  /** Also send it once as a push to everyone signed in to the app. */
  push: z.boolean().default(false),
});
export type SaveAnnouncementRequest = z.infer<typeof saveAnnouncementRequestSchema>;

/** Whether an announcement is still to be shown at `now`. */
export const announcementIsOn = (a: Pick<Announcement, 'endsAt'>, now: Date): boolean =>
  a.endsAt === null || new Date(a.endsAt) > now;

/** Contact details in Тусламж and on the website (ADR-0130); null = not shown. */
export const siteContactsSchema = z.object({
  /** Null = the server's SUPPORT_EMAIL. Published as `supportEmail` in /v1/app-config. */
  email: z.string().nullable(),
  phone: z.string().nullable(),
  facebook: z.string().nullable(),
  instagram: z.string().nullable(),
});
export type SiteContacts = z.infer<typeof siteContactsSchema>;
export const noContacts: SiteContacts = {
  email: null,
  phone: null,
  facebook: null,
  instagram: null,
};

const emptyToNull = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? null : value;

/** An https link on one of `hosts` (or a subdomain); "facebook.com/name" gets its https://. */
const linkOn = (hosts: readonly string[]) =>
  z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(300)
      .transform((value) => `https://${value.replace(/^https?:\/\//i, '')}`)
      .refine((value) => {
        if (!URL.canParse(value)) return false;
        const { hostname, username } = new URL(value);
        return username === '' && hosts.some((h) => hostname === h || hostname.endsWith(`.${h}`));
      })
      .nullable(),
  );

/** PUT /v1/admin/site-content/contacts. An empty field clears that contact. */
export const saveContactsRequestSchema = z.object({
  email: z.preprocess(emptyToNull, z.string().trim().max(200).pipe(z.email()).nullable()),
  phone: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .regex(/^\+?\d(?:[ -]?\d){5,14}$/)
      .nullable(),
  ),
  facebook: linkOn(['facebook.com', 'fb.com', 'fb.me', 'm.me']),
  instagram: linkOn(['instagram.com']),
});
export type SaveContactsRequest = z.infer<typeof saveContactsRequestSchema>;

/** "1.12" or "1.12.0", stored with three numbers. Empty = not set. */
const versionInput = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .regex(/^\d{1,4}\.\d{1,4}(\.\d{1,4})?$/)
    .transform((value) => parseVersion(value)!.join('.'))
    .nullable(),
);

/** One store's versions: `latest` = a card in older apps, `minimum` = older apps are blocked. */
const savePlatformVersionsSchema = z
  .object({ latest: versionInput, minimum: versionInput })
  // A minimum nobody can install yet would lock every member out.
  .refine(
    (v) => v.minimum === null || (v.latest !== null && !isOlderVersion(v.latest, v.minimum)),
    {
      path: ['minimum'],
    },
  );

/** PUT /v1/admin/site-content/versions (ADR-0132) */
export const saveAppVersionsRequestSchema = z.object({
  ios: savePlatformVersionsSchema,
  android: savePlatformVersionsSchema,
});
export type SaveAppVersionsRequest = z.infer<typeof saveAppVersionsRequestSchema>;

const platformVersionsSchema = z.object({
  latest: semverSchema.nullable(),
  minimum: semverSchema.nullable(),
});
export const appVersionsSchema = z.object({
  ios: platformVersionsSchema,
  android: platformVersionsSchema,
});
export type AppVersions = z.infer<typeof appVersionsSchema>;

/** GET /v1/site-content. Public: read by the app's Нүүр and Тусламж, and the website. */
export const siteContentResponseSchema = z.object({
  terms: siteTextSchema.nullable(),
  help: siteTextSchema.nullable(),
  // Defaults: an older server's answer must still parse.
  announcement: announcementSchema.nullable().default(null),
  contacts: siteContactsSchema.omit({ email: true }).default(noContacts),
});
export type SiteContentResponse = z.infer<typeof siteContentResponseSchema>;

/** GET /v1/admin/site-content, and the answer of every change to it. */
export const adminSiteContentResponseSchema = siteContentResponseSchema.extend({
  images: z.object({ front: z.string().nullable(), home: z.string().nullable() }),
  contacts: siteContactsSchema,
  versions: appVersionsSchema,
});
export type AdminSiteContentResponse = z.infer<typeof adminSiteContentResponseSchema>;

export const siteImageParamsSchema = z.object({ slot: siteImageSlotSchema });
export const siteTextParamsSchema = z.object({ kind: siteTextKindSchema });

/** A section's text as paragraphs (strings) and bulleted lists (arrays), in order. */
export function parseSiteText(text: string): Array<string | string[]> {
  const parts: Array<string | string[]> = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (line === '') continue;
    const bullet = /^[-•]\s+(.*)$/.exec(line);
    if (!bullet) {
      parts.push(line);
      continue;
    }
    const last = parts.at(-1);
    if (Array.isArray(last)) last.push(bullet[1]!);
    else parts.push([bullet[1]!]);
  }
  return parts;
}
