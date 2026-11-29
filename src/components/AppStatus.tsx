import { applyUpdate, usePwa } from '../lib/pwa';
import './AppStatus.css';

/** Offline notice and "new version" prompt. Both are polite and never steal focus. */
export function AppStatus() {
  const { online, waiting } = usePwa();
  return (
    <div className="app-status" role="status">
      {!online && (
        <p className="app-status-bar">
          You’re offline. You can keep browsing pages you’ve seen; log in and checkout need a connection.
        </p>
      )}
      {waiting && (
        <div className="app-status-bar app-status-update">
          <p>A new version of shopr is ready.</p>
          <button type="button" className="btn btn-primary" onClick={applyUpdate}>
            Reload to update
          </button>
        </div>
      )}
    </div>
  );
}
