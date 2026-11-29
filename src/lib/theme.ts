import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';
const KEY = 'shopr-theme';
const DARK = '(prefers-color-scheme: dark)';
const listeners = new Set<() => void>();

function current(): Theme {
  const set = document.documentElement.dataset.theme;
  if (set === 'light' || set === 'dark') return set;
  return window.matchMedia(DARK).matches ? 'dark' : 'light';
}

export function setTheme(theme: Theme): void {
  const apply = () => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(KEY, theme);
    } catch {
      /* private mode */
    }
    listeners.forEach((l) => l());
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced && 'startViewTransition' in document) document.startViewTransition(apply);
  else apply();
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      const mq = window.matchMedia(DARK);
      mq.addEventListener('change', cb);
      return () => {
        listeners.delete(cb);
        mq.removeEventListener('change', cb);
      };
    },
    current,
    () => 'light',
  );
}
