import { randomUUID } from 'node:crypto';
import {
  announcementIsOn,
  announcementSchema,
  appConfigKeys,
  noContacts,
  siteContactsSchema,
  siteTextSchema,
  type AdminSiteContentResponse,
  type Announcement,
  type SaveAnnouncementRequest,
  type SaveContactsRequest,
  type SaveSiteTextRequest,
  type SiteContacts,
  type SiteContentResponse,
  type SiteImageSlot,
  type SiteText,
  type SiteTextKind,
} from '@ongod/shared';
import type { z } from 'zod';
import type { MediaUrls } from '../catalog/media';
import type { Db } from '../db';
import { AppError } from '../errors';
import type { User } from '../generated/prisma/client';
import { processSiteImage } from '../media/cover';
import { enqueueSiteImageUpload, enqueueStorageDelete, siteImageKey } from '../media/jobs';
import type { UploadDirs } from '../media/storage';
import { enqueueBroadcast } from '../push/broadcast';
import { audit } from './audit';

const TEXT_KEY = { terms: appConfigKeys.siteTerms, help: appConfigKeys.siteHelp } as const;
/** AppConfig.value is a TEXT column (65,535 bytes); a Cyrillic letter takes two. */
const MAX_TEXT_BYTES = 60_000;

/** A stored JSON value, or null when there is none (or a hand-edited row that no longer parses). */
function readJson<S extends z.ZodType>(schema: S, value: string | undefined): z.infer<S> | null {
  if (value === undefined) return null;
  try {
    return schema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

/**
 * "Апп тохиргоо" (ADR-0129, ADR-0130): the front and Нүүр pictures, the terms, the help text, the
 * announcement and the contacts. Everything lives in AppConfig; no row = the built-in one, or none.
 */
export function createSiteContentService(deps: {
  db: Db;
  media: MediaUrls;
  dirs: UploadDirs;
  now?: (() => Date) | undefined;
}) {
  const { db, media, dirs } = deps;
  const now = deps.now ?? (() => new Date());

  const values = async (keys: string[]) =>
    new Map(
      (await db.appConfig.findMany({ where: { key: { in: keys } } })).map((r) => [r.key, r.value]),
    );

  const images = async (): Promise<AdminSiteContentResponse['images']> => {
    const rows = await values(Object.values(siteImageKey));
    const url = (slot: SiteImageSlot) => {
      const path = rows.get(siteImageKey[slot]);
      return path ? media.cover(path, now()).coverUrl : null;
    };
    return { front: url('front'), home: url('home') };
  };

  /** Everything but the pictures, as stored: an ended announcement and the e-mail included. */
  const stored = async () => {
    const rows = await values([
      ...Object.values(TEXT_KEY),
      appConfigKeys.siteAnnouncement,
      appConfigKeys.siteContacts,
    ]);
    return {
      terms: readJson(siteTextSchema, rows.get(TEXT_KEY.terms)),
      help: readJson(siteTextSchema, rows.get(TEXT_KEY.help)),
      announcement: readJson(announcementSchema, rows.get(appConfigKeys.siteAnnouncement)),
      contacts: readJson(siteContactsSchema, rows.get(appConfigKeys.siteContacts)) ?? noContacts,
    };
  };

  return {
    images,

    /** What anyone may read (GET /v1/site-content): no announcement that has ended. */
    async published(): Promise<SiteContentResponse> {
      const { announcement, ...rest } = await stored();
      const on = announcement !== null && announcementIsOn(announcement, now());
      return { ...rest, announcement: on ? announcement : null };
    },

    /** The support address set in the admin; null = the server's SUPPORT_EMAIL. */
    async contactEmail(): Promise<string | null> {
      const rows = await values([appConfigKeys.siteContacts]);
      const contacts = readJson(siteContactsSchema, rows.get(appConfigKeys.siteContacts));
      return contacts?.email ?? null;
    },

    async all(): Promise<AdminSiteContentResponse> {
      const [i, s] = await Promise.all([images(), stored()]);
      return { ...s, images: i };
    },

    /** Replaces the announcement; with `push` a job sends it once to everyone signed in. */
    async saveAnnouncement(actor: User, body: SaveAnnouncementRequest) {
      if (!announcementIsOn(body, now())) throw new AppError(400, 'ANNOUNCEMENT_ENDED');
      const key = appConfigKeys.siteAnnouncement;
      const { title, text, endsAt, push } = body;
      await db.$transaction(async (tx) => {
        const row = await tx.appConfig.findUnique({ where: { key } });
        const old = readJson(announcementSchema, row?.value);
        // Only a new end date: the same announcement, so whoever closed it does not see it again.
        const same = old !== null && old.title === title && old.text === text && !push;
        const next: Announcement = {
          id: same ? old.id : randomUUID(),
          title,
          text,
          endsAt,
          updatedAt: now().toISOString(),
        };
        const value = JSON.stringify(next);
        await tx.appConfig.upsert({ where: { key }, create: { key, value }, update: { value } });
        if (push) await enqueueBroadcast(tx, { title, body: text });
        await audit(tx, actor.id, 'site.announcement', 'SiteContent', 'announcement', {
          push,
          endsAt,
        });
      });
    },

    async removeAnnouncement(actor: User) {
      await db.$transaction(async (tx) => {
        const gone = await tx.appConfig.deleteMany({
          where: { key: appConfigKeys.siteAnnouncement },
        });
        if (gone.count === 0) return;
        await audit(tx, actor.id, 'site.announcement-remove', 'SiteContent', 'announcement', {});
      });
    },

    async saveContacts(actor: User, contacts: SaveContactsRequest) {
      const key = appConfigKeys.siteContacts;
      const value = JSON.stringify(contacts satisfies SiteContacts);
      await db.$transaction(async (tx) => {
        await tx.appConfig.upsert({ where: { key }, create: { key, value }, update: { value } });
        await audit(tx, actor.id, 'site.contacts', 'SiteContent', 'contacts', {
          set: Object.entries(contacts).flatMap(([name, v]) => (v === null ? [] : [name])),
        });
      });
    },

    /** Resizes (fast, local), then a job stores the file and points the setting at it. */
    async setImage(actor: User, slot: SiteImageSlot, image: Buffer) {
      const imageId = randomUUID();
      await processSiteImage(image, dirs, imageId, slot);
      await db.$transaction(async (tx) => {
        await enqueueSiteImageUpload(tx, slot, imageId);
        await audit(tx, actor.id, 'site.image', 'SiteContent', slot, { imageId });
      });
    },

    /** Back to the built-in picture; the stored file goes by a job. */
    async resetImage(actor: User, slot: SiteImageSlot) {
      const key = siteImageKey[slot];
      await db.$transaction(async (tx) => {
        const row = await tx.appConfig.findUnique({ where: { key } });
        if (!row) return;
        await tx.appConfig.deleteMany({ where: { key } });
        await enqueueStorageDelete(tx, [row.value]);
        await audit(tx, actor.id, 'site.image-reset', 'SiteContent', slot, {});
      });
    },

    async saveText(actor: User, kind: SiteTextKind, body: SaveSiteTextRequest) {
      const key = TEXT_KEY[kind];
      const text: SiteText = { sections: body.sections, updatedAt: now().toISOString() };
      const value = JSON.stringify(text);
      if (Buffer.byteLength(value) > MAX_TEXT_BYTES) throw new AppError(400, 'SITE_TEXT_TOO_LONG');
      await db.$transaction(async (tx) => {
        await tx.appConfig.upsert({ where: { key }, create: { key, value }, update: { value } });
        await audit(tx, actor.id, 'site.text', 'SiteContent', kind, {
          sections: body.sections.length,
        });
      });
    },

    /** Back to the built-in text. */
    async resetText(actor: User, kind: SiteTextKind) {
      const key = TEXT_KEY[kind];
      await db.$transaction(async (tx) => {
        const gone = await tx.appConfig.deleteMany({ where: { key } });
        if (gone.count > 0) await audit(tx, actor.id, 'site.text-reset', 'SiteContent', kind, {});
      });
    },
  };
}

export type SiteContentService = ReturnType<typeof createSiteContentService>;
