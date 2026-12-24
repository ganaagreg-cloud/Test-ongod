import { z } from 'zod';
import { PAGE_SIZE_DEFAULT, PAGE_SIZE_MAX } from './admin';

// /v1/admin categories, episodes and uploads (SPEC G). Roles ADMIN and OWNER, password login only (ADR-0040).

const idSchema = z.string().min(1).max(64);
const emptyToUndefined = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v);

export const contentIdParamsSchema = z.object({ id: idSchema });

// ---- Categories ----

export const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .min(2)
  .max(60);

export const categoryNameSchema = z.string().trim().min(1).max(100);

export const adminCategorySchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  sortOrder: z.number().int(),
  episodeCount: z.number().int(),
  /** Signed URL of the 16:9 category picture, null until one is uploaded. */
  coverUrl: z.string().nullable(),
});
export type AdminCategoryDto = z.infer<typeof adminCategorySchema>;
export const adminCategoriesResponseSchema = z.object({ categories: z.array(adminCategorySchema) });
export const adminCategoryResponseSchema = z.object({ category: adminCategorySchema });

export const createCategoryRequestSchema = z.object({
  name: categoryNameSchema,
  slug: slugSchema,
});
export const updateCategoryRequestSchema = z
  .object({ name: categoryNameSchema, slug: slugSchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0);
/** The new order: every category id, first to last. */
export const reorderCategoriesRequestSchema = z.object({ ids: z.array(idSchema).min(1).max(200) });

// ---- Tags ----

export const adminTagSchema = z.object({
  id: z.string(),
  name: z.string(),
  slug: z.string(),
  episodeCount: z.number().int(),
});
export type AdminTagDto = z.infer<typeof adminTagSchema>;
export const adminTagsResponseSchema = z.object({ tags: z.array(adminTagSchema) });
export const adminTagResponseSchema = z.object({ tag: adminTagSchema });
/** The slug is derived on the server from the name. */
export const createTagRequestSchema = z.object({ name: categoryNameSchema });
export const updateTagRequestSchema = z.object({ name: categoryNameSchema });

// ---- Series ----

export const adminSeriesSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string(),
  /** Signed cover URL; null until a cover is stored. */
  coverUrl: z.string().nullable(),
  episodeCount: z.number().int(),
});
export type AdminSeriesDto = z.infer<typeof adminSeriesSchema>;
export const adminSeriesDetailSchema = adminSeriesSchema.extend({
  /** Ordered by part. */
  episodes: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED', 'TRASHED']),
      seriesPart: z.number().int().nullable(),
    }),
  ),
});
export type AdminSeriesDetailDto = z.infer<typeof adminSeriesDetailSchema>;
export const adminSeriesListResponseSchema = z.object({ series: z.array(adminSeriesSchema) });
export const adminSeriesDetailResponseSchema = z.object({ series: adminSeriesDetailSchema });
export const createSeriesRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  description: z.string().trim().max(5000).optional(),
});
export type CreateSeriesRequest = z.infer<typeof createSeriesRequestSchema>;
export const updateSeriesRequestSchema = createSeriesRequestSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0);
export type UpdateSeriesRequest = z.infer<typeof updateSeriesRequestSchema>;
/** The new order: every episode id of the series, first to last. */
export const reorderSeriesRequestSchema = z.object({
  episodeIds: z.array(idSchema).min(1).max(500),
});

// ---- Playlists ----

export const adminPlaylistSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  description: z.string(),
  coverUrl: z.string().nullable(),
  showOnHome: z.boolean(),
  homeOrder: z.number().int(),
  isFeatured: z.boolean(),
  episodeCount: z.number().int(),
});
export type AdminPlaylistDto = z.infer<typeof adminPlaylistSchema>;
export const adminPlaylistDetailSchema = adminPlaylistSchema.extend({
  /** Ordered by position (1..n). */
  episodes: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.enum(['DRAFT', 'SCHEDULED', 'PUBLISHED', 'ARCHIVED', 'TRASHED']),
      position: z.number().int(),
    }),
  ),
});
export type AdminPlaylistDetailDto = z.infer<typeof adminPlaylistDetailSchema>;
export const adminPlaylistListResponseSchema = z.object({
  playlists: z.array(adminPlaylistSchema),
});
export const adminPlaylistDetailResponseSchema = z.object({ playlist: adminPlaylistDetailSchema });
export const createPlaylistRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: slugSchema,
  description: z.string().trim().max(5000).optional(),
  showOnHome: z.boolean().optional(),
});
export type CreatePlaylistRequest = z.infer<typeof createPlaylistRequestSchema>;
export const updatePlaylistRequestSchema = createPlaylistRequestSchema
  .partial()
  .refine((v) => Object.keys(v).length > 0);
export type UpdatePlaylistRequest = z.infer<typeof updatePlaylistRequestSchema>;
export const playlistItemsRequestSchema = z.object({
  episodeIds: z.array(idSchema).min(1).max(100),
});
/** Exactly the playlist's episode ids, first to last. */
export const reorderPlaylistRequestSchema = z.object({
  episodeIds: z.array(idSchema).min(1).max(500),
});
/** The home-page playlists in order (never the featured one: it is always first). */
export const reorderHomeRequestSchema = z.object({
  playlistIds: z.array(idSchema).min(1).max(100),
});
export const playlistItemParamsSchema = z.object({ id: idSchema, episodeId: idSchema });

// ---- Episodes ----

export const episodeStatusSchema = z.enum([
  'DRAFT',
  'SCHEDULED',
  'PUBLISHED',
  'ARCHIVED',
  'TRASHED',
]);

/** ADR-0110: an episode in the admin's trash is removed for good after this many hours. */
export const TRASH_KEEP_HOURS = 72;
export type EpisodeStatus = z.infer<typeof episodeStatusSchema>;
export const mediaStatusSchema = z.enum(['UPLOADING', 'PROCESSING', 'READY', 'FAILED']);
/** An upload whose row has not changed for this long is treated as stuck (admin list, dashboard). */
export const STUCK_UPLOAD_MS = 15 * 60_000;

/** One media file per episode, audio or video (ADR-0038). */
export const mediaKindSchema = z.enum(['AUDIO', 'VIDEO']);
export type MediaKind = z.infer<typeof mediaKindSchema>;

export const ALLOWED_AUDIO_EXTENSIONS = ['mp3', 'm4a', 'aac', 'wav'] as const;
export const MAX_AUDIO_BYTES = 512 * 1024 * 1024;
export const ALLOWED_VIDEO_EXTENSIONS = ['mp4', 'mov', 'm4v'] as const;
/** A 40-minute 720p export is about 0.5–1.5 GB (ASSUMPTION, docs/reports/VIDEO-2026-10-18.md). */
export const MAX_VIDEO_BYTES = 4 * 1024 * 1024 * 1024;

/** AUDIO or VIDEO from a file name's extension; null when neither is allowed. */
export function mediaKindOfFile(filename: string): MediaKind | null {
  const extension = filename.split('.').pop()?.toLowerCase() ?? '';
  if ((ALLOWED_AUDIO_EXTENSIONS as readonly string[]).includes(extension)) return 'AUDIO';
  if ((ALLOWED_VIDEO_EXTENSIONS as readonly string[]).includes(extension)) return 'VIDEO';
  return null;
}

export const maxBytesOf = (kind: MediaKind) =>
  kind === 'VIDEO' ? MAX_VIDEO_BYTES : MAX_AUDIO_BYTES;
export const MAX_COVER_BYTES = 10 * 1024 * 1024;

export const adminMediaSchema = z.object({
  id: z.string(),
  kind: mediaKindSchema,
  status: mediaStatusSchema,
  /** Why the file could not be stored or processed (status FAILED). */
  failReason: z.string().nullable(),
  sizeBytes: z.number().int().nullable(),
  durationSec: z.number().int().nullable(),
  /** Last change of the file's row; an old UPLOADING one means the upload is stuck. */
  updatedAt: z.iso.datetime(),
});

export const adminEpisodeSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  status: episodeStatusSchema,
  category: z.object({ id: z.string(), name: z.string() }),
  /** Signed cover URLs; null until a cover is stored (or when storage is not configured). */
  coverUrl: z.string().nullable(),
  thumbUrl: z.string().nullable(),
  hasCover: z.boolean(),
  scheduledFor: z.iso.datetime().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  media: adminMediaSchema.nullable(),
  /** What is still missing before the episode can be published: cover and/or a ready media file. */
  missing: z.array(z.enum(['cover', 'media'])),
  series: z.object({ id: z.string(), title: z.string() }).nullable(),
  seriesPart: z.number().int().nullable(),
  tags: z.array(z.object({ id: z.string(), name: z.string() })),
  notifyOnPublish: z.boolean(),
  isFree: z.boolean(),
  pushText: z.string().nullable(),
  /** Set while the episode is in the trash: when it went there and when it will be removed. */
  trashedAt: z.iso.datetime().nullable(),
  purgeAt: z.iso.datetime().nullable(),
});
export type AdminEpisodeDto = z.infer<typeof adminEpisodeSchema>;
/** One episode on its own page: also its full text ("Зохиол"), which the lists leave out. */
export const adminEpisodeDetailSchema = adminEpisodeSchema.extend({ script: z.string() });
export type AdminEpisodeDetail = z.infer<typeof adminEpisodeDetailSchema>;
export const adminEpisodeResponseSchema = z.object({ episode: adminEpisodeDetailSchema });

export const MAX_CALENDAR_SPAN_DAYS = 62;
const queryDatetime = z.preprocess(emptyToUndefined, z.iso.datetime({ offset: true }).optional());

export const listAdminEpisodesQuerySchema = z
  .object({
    status: z.preprocess(emptyToUndefined, episodeStatusSchema.optional()),
    categoryId: z.preprocess(emptyToUndefined, idSchema.optional()),
    seriesId: z.preprocess(emptyToUndefined, idSchema.optional()),
    tagId: z.preprocess(emptyToUndefined, idSchema.optional()),
    playlistId: z.preprocess(emptyToUndefined, idSchema.optional()),
    /** The newest media file's status, or NONE for episodes without media. */
    mediaStatus: z.preprocess(
      emptyToUndefined,
      z.union([mediaStatusSchema, z.literal('NONE')]).optional(),
    ),
    /** Always newest first. */
    sort: z.preprocess(
      emptyToUndefined,
      z.enum(['created', 'published', 'scheduled']).default('created'),
    ),
    /** Calendar range on scheduledFor OR publishedAt: from inclusive, to exclusive, both or neither. */
    from: queryDatetime,
    to: queryDatetime,
    q: z.preprocess(emptyToUndefined, z.string().trim().min(1).max(100).optional()),
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    limit: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
  })
  .refine((v) => (v.from === undefined) === (v.to === undefined))
  .refine((v) => {
    if (v.from === undefined || v.to === undefined) return true;
    const span = new Date(v.to).getTime() - new Date(v.from).getTime();
    return span > 0 && span <= MAX_CALENDAR_SPAN_DAYS * 24 * 60 * 60_000;
  });
export type ListAdminEpisodesQuery = z.infer<typeof listAdminEpisodesQuerySchema>;
export const adminEpisodesPageSchema = z.object({
  items: z.array(adminEpisodeSchema),
  total: z.number().int(),
  /** Episodes per status under every filter except `status` itself (the tab counts). */
  counts: z.record(episodeStatusSchema, z.number().int()),
  page: z.number().int(),
  limit: z.number().int(),
});

/** Longest "Зохиол" (ADR-0131): a 60-minute episode is about 9,000-10,000 words, 60,000-75,000 characters. */
export const EPISODE_SCRIPT_MAX = 100_000;

export const createEpisodeRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).default(''),
  categoryId: idSchema,
  seriesId: idSchema.nullable().optional(),
  seriesPart: z.number().int().min(1).max(9999).nullable().optional(),
  tagIds: z.array(idSchema).max(20).optional(),
  notifyOnPublish: z.boolean().optional(),
  isFree: z.boolean().optional(),
  pushText: z.string().trim().max(180).nullable().optional(),
  /** The full text of the episode; '' removes it. Kept as typed (not trimmed). */
  script: z.string().max(EPISODE_SCRIPT_MAX).optional(),
});
export type CreateEpisodeRequest = z.infer<typeof createEpisodeRequestSchema>;
export const updateEpisodeRequestSchema = createEpisodeRequestSchema
  .partial()
  // Without this the '' default of a new episode would blank the text on every partial edit.
  .extend({ description: z.string().trim().max(5000).optional() })
  .refine((v) => Object.keys(v).length > 0);
export type UpdateEpisodeRequest = z.infer<typeof updateEpisodeRequestSchema>;

/** An instant with its offset, e.g. "2026-10-20T09:00:00+08:00" (Asia/Ulaanbaatar). */
export const scheduleRequestSchema = z.object({ scheduledFor: z.iso.datetime({ offset: true }) });

// ---- Subscription history and device removal (admin) ----

export const removeDeviceParamsSchema = z.object({ id: idSchema, deviceId: idSchema });

// ---- Preview and bulk actions ----

export const previewResponseSchema = z.object({
  kind: mediaKindSchema,
  url: z.string(),
  expiresAt: z.iso.datetime(),
});
export type PreviewResponse = z.infer<typeof previewResponseSchema>;

export const BULK_MAX_IDS = 100;
export const bulkActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('setCategory'), categoryId: idSchema }),
  z.object({ type: z.literal('addToPlaylist'), playlistId: idSchema }),
  z.object({ type: z.literal('addTag'), tagId: idSchema }),
  z.object({ type: z.literal('removeTag'), tagId: idSchema }),
  z.object({ type: z.literal('publish') }),
  z.object({ type: z.literal('archive') }),
]);
export type BulkAction = z.infer<typeof bulkActionSchema>;
export const bulkRequestSchema = z.object({
  ids: z.array(idSchema).min(1).max(BULK_MAX_IDS),
  action: bulkActionSchema,
});
export type BulkRequest = z.infer<typeof bulkRequestSchema>;
export const bulkResponseSchema = z.object({ updated: z.number().int() });
