import { useSyncExternalStore } from 'react';

type State = { waiting: ServiceWorker | null; online: boolean };
let state: State = { waiting: null, online: typeof navigator === 'undefined' ? true : navigator.onLine };
const listeners = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

/**
 * Register the service worker in production builds only. Failures are ignored:
 * the app works exactly the same without it.
 */
export function registerServiceWorker(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
      const track = (worker: ServiceWorker | null) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          // Only prompt when replacing an existing worker, not on first install.
          if (worker.state === 'installed' && navigator.serviceWorker.controller) set({ waiting: worker });
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) set({ waiting: reg.waiting });
      track(reg.installing);
      reg.addEventListener('updatefound', () => track(reg.installing));
      // Look for a new version when the tab comes back into view.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void reg.update().catch(() => undefined);
      });
    } catch {
      /* unsupported or blocked: carry on without offline support */
    }
  });

  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (state.waiting && !reloading) {
      reloading = true;
      window.location.reload();
    }
  });
}

export function applyUpdate(): void {
  state.waiting?.postMessage({ type: 'SKIP_WAITING' });
}

export function usePwa(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}
