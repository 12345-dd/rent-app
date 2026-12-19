/**
 * Public API of the auth module. Other modules and the app import from here
 * only, never from files inside this folder.
 */
export { default as authRouter } from './auth.routes.js';
export { requireAuth } from './auth.middleware.js';
// Used by payments: "received by" can be anyone, typed by name.
export { findOrCreatePerson } from './auth.service.js';
export { personName } from './auth.validators.js';
