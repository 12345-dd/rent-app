import { createContext } from 'react';

/**
 * Value: { user, isLoggedIn, signIn({ token, user }), signOut() }
 * Provided by <AuthProvider>, read with the useAuth() hook.
 * (Kept in its own file so React Fast Refresh works for AuthProvider.jsx.)
 */
export const AuthContext = createContext(null);
