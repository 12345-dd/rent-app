import { useAuth } from '../../modules/auth';
import { useConfirm } from '../../shared/ui/confirm/ConfirmContext';

/** Log out, after an "Are you sure?" (used by the sidebar and the phone menu). */
export function useLogOut() {
  const { signOut } = useAuth();
  const confirm = useConfirm();
  return async () => {
    const sure = await confirm({
      title: 'Log out?',
      message: 'To come back in, you will need your name and the family password.',
      confirmLabel: 'Yes, log out',
      tone: 'danger',
    });
    if (sure) signOut();
  };
}
