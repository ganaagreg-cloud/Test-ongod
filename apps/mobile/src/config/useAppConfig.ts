import { useQuery } from '@tanstack/react-query';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { isOlderVersion } from '@ongod/shared';
import { api } from '../api';

/** The installed version: the real native one, or the app config's in the browser preview. */
export const installedVersion = (): string | null =>
  Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? null;

/**
 * GET /v1/app-config on start (SPEC I). One try only: with no network the app opens normally
 * (login needs the network anyway), and it checks again whenever it returns to the foreground.
 */
export function useAppConfig() {
  const query = useQuery({
    queryKey: ['app-config'],
    queryFn: ({ signal }) => api.appConfig(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });

  const platform = Platform.OS === 'ios' ? 'ios' : 'android';
  const latest = query.data?.latestVersion[platform] ?? null;
  return {
    /** First answer still on its way (neither data nor an error yet). */
    pending: query.isPending,
    /** The installed version is older than the server's minimum: show the blocking screen. */
    updateRequired: isOlderVersion(installedVersion(), query.data?.minVersion[platform]),
    /** The newer version in the store (ADR-0132); null = this one is the newest, or unknown. */
    newerVersion: isOlderVersion(installedVersion(), latest) ? latest : null,
    /** The server offers Google / Apple sign-in (SOCIAL_LOGIN). */
    socialLogin: query.data?.socialLogin ?? false,
    /** The published contact shown under the comments when set (SPEC L, ADR-0062). */
    supportEmail: query.data?.supportEmail ?? null,
    /** The server switch of ADR-0076 / ADR-0090; false until the server says otherwise. */
    inAppPayment: query.data?.inAppPayment ?? false,
    /** Pictures set in the admin (ADR-0129); null = the built-in painting, no banner. */
    frontImageUrl: query.data?.frontImageUrl ?? null,
    homeImageUrl: query.data?.homeImageUrl ?? null,
  };
}
