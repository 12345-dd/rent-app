import { useSyncExternalStore } from 'react';
import { canPromptInstall, isInstalledHere, isPhoneOrTablet, onInstallChange } from './pwaInstall';

/** Re-renders when the browser's install offer appears or the app gets installed. */
export function useInstallState() {
  const canPrompt = useSyncExternalStore(onInstallChange, canPromptInstall, () => false);
  const installed = useSyncExternalStore(onInstallChange, isInstalledHere, () => false);
  // Phones always get the button (iPhone has no install API, so it shows the steps);
  // computers only when the browser can actually install.
  const show = !installed && (canPrompt || isPhoneOrTablet());
  return { canPrompt, installed, show };
}
