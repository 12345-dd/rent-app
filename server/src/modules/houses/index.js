/**
 * Public API of the houses module (houses + rooms).
 * Other modules import only from this file. In Step 3 the tenancies module
 * will use functions exported here to mark a room occupied, instead of
 * touching the Room model directly.
 */
export { housesRouter, roomsRouter } from './houses.routes.js';
