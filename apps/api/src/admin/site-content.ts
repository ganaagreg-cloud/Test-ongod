import { randomUUID } from 'node:crypto';
import {
  appConfigKeys,
  siteTextSchema,
  type AdminSiteContentResponse,
  type SaveSiteTextRequest,
  type SiteContentResponse,
  type SiteImageSlot,
  type SiteText,
  type SiteTextKind,
} from '@ongod/shared';
import type { MediaUrls } from '../catalog/media';
import type { Db } from '../db';
import { AppError } from '../errors';
import type { User } from '../generated/prisma/client';
import { processSiteImage } from '../media/cover';
import { enqueueSiteImageUpload, enqueueStorageDelete, siteImageKey } from '../media/jobs';
import type { UploadDirs } from '../media/storage';
import { audit } from './audit';

const TEXT_KEY = { terms: appConfigKeys.siteTerms, help: appConfigKeys.siteHelp } as const;
/** AppConfig.value is a TEXT column (65,535 bytes); a Cyrillic letter takes two. */
const MAX_TEXT_BYTES = 60_000;

/** A stored text, or null when there is none (or a hand-edited row that no longer parses). */
function readText(value: string | undefined): SiteText | null {
  if (value === undefined) return null;
  try {
    return siteTextSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

/**
 * "Апп тохиргоо" (ADR-0129): the front and Нүүр pictures, the terms and the help text. Everything
 * lives in AppConfig; no row = the built-in picture or text.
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

  const texts = async (): Promise<SiteContentResponse> => {
    const rows = await values(Object.values(TEXT_KEY));
    return { terms: readText(rows.get(TEXT_KEY.terms)), help: readText(rows.get(TEXT_KEY.help)) };
  };

  return {
    images,
    texts,

    async all(): Promise<AdminSiteContentResponse> {
      const [i, t] = await Promise.all([images(), texts()]);
      return { ...t, images: i };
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
