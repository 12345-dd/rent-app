/**
 * Public API of the auth module. Code outside this folder imports from here
 * only, never from the files inside it.
 */
export { AuthProvider } from './AuthProvider';
export { LoginPage } from './LoginPage';
export { ProtectedRoute } from './ProtectedRoute';
export { useAuth } from './useAuth';
export { peopleKey, roleLabel, usePeople } from './queries';
