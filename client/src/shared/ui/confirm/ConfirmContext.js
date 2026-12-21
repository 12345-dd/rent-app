import { createContext, useContext } from 'react';

export const ConfirmContext = createContext(null);

/** `await confirm({ title, message, confirmLabel, tone })` → true when the user taps the confirm button. */
export function useConfirm() {
  const confirm = useContext(ConfirmContext);
  if (!confirm) throw new Error('useConfirm must be used inside <ConfirmProvider>');
  return confirm;
}
