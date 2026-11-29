import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { gql } from './graphql';
import { MeDocument } from './queries';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** Tracks the user's reduced-motion preference live. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(REDUCED_QUERY);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

export const meQueryKey = ['me'] as const;

/** The signed-in shopper, or null for guests. */
export function useMe() {
  return useQuery({
    queryKey: meQueryKey,
    queryFn: async () => (await gql(MeDocument)).me,
    staleTime: 60_000,
  });
}
