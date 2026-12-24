// Server data for the signed-in screens (React Query). Keys in one place so a change in one screen
// (a bookmark, an edited profile) updates the others.
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from '@tanstack/react-query';
import type {
  CommentReportReason,
  EpisodeDetail,
  EpisodesPage,
  EpisodeSort,
  HomeResponse,
  PlaylistPage,
  SeriesPage,
} from '@ongod/shared';
import { api } from '../api';
import { pagesWithSaved, withSaved } from '../lib/episode';

export interface LibraryFilter {
  category?: string | undefined;
  tag?: string | undefined;
  q?: string | undefined;
  sort: EpisodeSort;
}

export const keys = {
  home: ['home'] as const,
  categories: ['categories'] as const,
  tags: ['tags'] as const,
  series: (id: string) => ['series', id] as const,
  seriesAll: ['series'] as const,
  playlist: (id: string) => ['playlist', id] as const,
  playlistAll: ['playlist'] as const,
  library: (filter: LibraryFilter) => ['library', filter] as const,
  libraryAll: ['library'] as const,
  episode: (id: string) => ['episode', id] as const,
  episodeAll: ['episode'] as const,
  script: (id: string) => ['script', id] as const,
  saved: ['saved'] as const,
  stats: ['me', 'stats'] as const,
  notifications: ['me', 'notifications'] as const,
  siteContent: ['site-content'] as const,
  devices: ['me', 'devices'] as const,
  comments: (episodeId: string) => ['comments', episodeId] as const,
  commentsAll: ['comments'] as const,
  blocks: ['me', 'blocks'] as const,
};

/** Library and saved pages: 20 per request. */
const PAGE = 20;

export const useHome = () => useQuery({ queryKey: keys.home, queryFn: () => api.home() });

export const useCategories = () =>
  useQuery({ queryKey: keys.categories, queryFn: () => api.categories(), staleTime: 5 * 60_000 });

export const useTags = () =>
  useQuery({ queryKey: keys.tags, queryFn: () => api.tags(), staleTime: 5 * 60_000 });

export const useSeries = (id: string) =>
  useQuery({ queryKey: keys.series(id), queryFn: () => api.series(id).then((r) => r.series) });

export const usePlaylist = (id: string) =>
  useQuery({
    queryKey: keys.playlist(id),
    queryFn: () => api.playlist(id).then((r) => r.playlist),
  });

export const useLibrary = (filter: LibraryFilter) =>
  useInfiniteQuery({
    queryKey: keys.library(filter),
    queryFn: ({ pageParam }) =>
      api.episodes({ ...filter, limit: PAGE, ...(pageParam ? { cursor: pageParam } : {}) }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const useEpisode = (id: string) =>
  useQuery({
    queryKey: keys.episode(id),
    queryFn: () => api.episode(id).then((r) => r.episode),
  });

/** "Зохиол" (ADR-0131), up to 200 KB: asked for only once the member opens it. */
export const useEpisodeScript = (id: string, enabled: boolean) =>
  useQuery({
    queryKey: keys.script(id),
    queryFn: () => api.episodeScript(id).then((r) => r.script),
    staleTime: 10 * 60_000,
    enabled,
  });

export const useSavedList = () =>
  useInfiniteQuery({
    queryKey: keys.saved,
    queryFn: ({ pageParam }) => api.saved(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
  });

export const useStats = () => useQuery({ queryKey: keys.stats, queryFn: () => api.stats() });

/** The bell on Нүүр (ADR-0099). Fresh for 30 s; Нүүр asks again whenever it comes into view. */
export const useNotifications = () =>
  useQuery({
    queryKey: keys.notifications,
    queryFn: () => api.notifications(),
    staleTime: 30_000,
  });

export const useDevices = () => useQuery({ queryKey: keys.devices, queryFn: () => api.devices() });

/** Sets one episode's bookmark in every cached list; returns how to undo it. */
function setSavedEverywhere(client: QueryClient, id: string, saved: boolean): () => void {
  const touched: Array<[readonly unknown[], unknown]> = [];
  const update = <T>(queryKey: readonly unknown[], change: (data: T) => T) => {
    for (const [key, data] of client.getQueriesData<T>({ queryKey })) {
      if (data === undefined) continue;
      touched.push([key, data]);
      client.setQueryData<T>(key, change(data));
    }
  };
  update<HomeResponse>(keys.home, (home) => ({
    ...home,
    continueListening: withSaved(home.continueListening, id, saved),
    latest: withSaved(home.latest, id, saved),
    thisWeek: withSaved(home.thisWeek, id, saved),
    featured: withSaved(home.featured, id, saved),
    playlists: home.playlists.map((pl) => ({ ...pl, items: withSaved(pl.items, id, saved) })),
  }));
  update<SeriesPage | PlaylistPage>(keys.seriesAll, (page) => ({
    ...page,
    items: withSaved(page.items, id, saved),
  }));
  update<SeriesPage | PlaylistPage>(keys.playlistAll, (page) => ({
    ...page,
    items: withSaved(page.items, id, saved),
  }));
  update<InfiniteData<EpisodesPage>>(keys.libraryAll, (data) => pagesWithSaved(data, id, saved));
  update<InfiniteData<EpisodesPage>>(keys.saved, (data) => pagesWithSaved(data, id, saved, true));
  update<EpisodeDetail>(keys.episodeAll, (detail) => ({
    ...(detail.id === id ? { ...detail, saved } : detail),
    next: withSaved(detail.next, id, saved),
    nextInSeries: detail.nextInSeries
      ? (withSaved([detail.nextInSeries], id, saved)[0] ?? null)
      : null,
  }));
  return () => {
    for (const [key, data] of touched) client.setQueryData(key, data);
  };
}

/** The bookmark: shows at once, rolls back if the server refuses. */
export function useToggleSaved() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      saved ? api.save(id) : api.unsave(id),
    onMutate: async ({ id, saved }) => {
      await client.cancelQueries({ queryKey: keys.saved });
      return { undo: setSavedEverywhere(client, id, saved) };
    },
    onError: (_error, _vars, context) => context?.undo(),
    // A newly saved episode belongs at the top of Хадгалсан: fetch that list again.
    onSettled: (_data, _error, { saved }) => {
      if (saved) void client.invalidateQueries({ queryKey: keys.saved });
    },
  });
}

// ---- Сэтгэгдэл (SPEC L, ADR-0061) ----

export const useComments = (episodeId: string, enabled = true) =>
  useInfiniteQuery({
    queryKey: keys.comments(episodeId),
    queryFn: ({ pageParam }) => api.comments(episodeId, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled,
  });

/** Post, edit, delete, report and block all end by reading the list again. */
export function useCommentActions(episodeId: string) {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey: keys.comments(episodeId) });
  return {
    post: useMutation({
      mutationFn: (body: string) => api.postComment(episodeId, body),
      onSuccess: refresh,
    }),
    edit: useMutation({
      mutationFn: (v: { id: string; body: string }) => api.editComment(v.id, v.body),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (id: string) => api.deleteComment(id),
      onSuccess: refresh,
    }),
    report: useMutation({
      mutationFn: (v: { id: string; reason: CommentReportReason }) =>
        api.reportComment(v.id, v.reason),
    }),
    block: useMutation({
      mutationFn: (id: string) => api.blockCommentAuthor(id),
      onSuccess: () => {
        void client.invalidateQueries({ queryKey: keys.commentsAll });
        void client.invalidateQueries({ queryKey: keys.blocks });
      },
    }),
  };
}

export const useBlockedUsers = () =>
  useQuery({ queryKey: keys.blocks, queryFn: () => api.blockedUsers() });

export function useUnblock() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => api.unblockUser(userId),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: keys.blocks });
      void client.invalidateQueries({ queryKey: keys.commentsAll });
    },
  });
}
