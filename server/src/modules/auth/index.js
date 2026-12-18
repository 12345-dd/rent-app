/**
 * Public API of the auth module. Other modules and the app import from here
 * only, never from files inside this folder.
 */
export { default as authRouter } from './auth.routes.js';
export { requireAuth } from './auth.middleware.js';
