import { useSyncExternalStore } from 'react';

function subscribe(listener) {
  window.addEventListener('online', listener);
  window.addEventListener('offline', listener);
  return () => {
    window.removeEventListener('online', listener);
    window.removeEventListener('offline', listener);
  };
}

/** false while the phone or computer has no internet. */
export function useOnline() {
  return useSyncExternalStore(subscribe, () => navigator.onLine);
}
