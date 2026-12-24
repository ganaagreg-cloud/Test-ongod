import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { keys } from './queries';

/** What the admin set in "Апп тохиргоо" (ADR-0129, ADR-0130): help text, announcement, contacts. */
export const useSiteContent = () =>
  useQuery({
    queryKey: keys.siteContent,
    queryFn: ({ signal }) => api.siteContent(signal),
    staleTime: 5 * 60_000,
    retry: false, // offline: straight to the built-in text
  });
