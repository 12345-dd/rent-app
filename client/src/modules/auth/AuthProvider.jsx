import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { setUnauthorizedHandler } from '../../shared/api/client';
import { authStorage } from '../../shared/utils/authStorage';
import { AuthContext } from './AuthContext';

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState(() => authStorage.load());

  const signIn = useCallback(({ token, user }) => {
    authStorage.save({ token, user });
    setSession({ token, user });
  }, []);

  const signOut = useCallback(() => {
    authStorage.clear();
    setSession(null);
    // Drop all cached server data so nothing from this session is shown later.
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(() => {});
  }, [signOut]);

  const value = useMemo(
    () => ({ user: session?.user ?? null, isLoggedIn: Boolean(session), signIn, signOut }),
    [session, signIn, signOut],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}
