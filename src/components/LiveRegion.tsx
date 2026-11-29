import { useAnnouncer } from '../store/announcer';

/**
 * One polite live region for the whole app. The nonce re-keys the node so the
 * same message (e.g. adding the same item twice) is announced again.
 */
export function LiveRegion() {
  const { message, nonce } = useAnnouncer();
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      <span key={nonce}>{message}</span>
    </div>
  );
}
