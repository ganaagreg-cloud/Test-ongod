import { z } from 'zod';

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

/** GET /v1/site-content. Public: read by the app's Тусламж and the website. */
export const siteContentResponseSchema = z.object({
  terms: siteTextSchema.nullable(),
  help: siteTextSchema.nullable(),
});
export type SiteContentResponse = z.infer<typeof siteContentResponseSchema>;

/** GET /v1/admin/site-content, and the answer of every change to it. */
export const adminSiteContentResponseSchema = siteContentResponseSchema.extend({
  images: z.object({ front: z.string().nullable(), home: z.string().nullable() }),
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
