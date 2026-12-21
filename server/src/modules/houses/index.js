/**
 * Public API of the houses module (houses + rooms).
 * Other modules import only from this file, never from files inside it, so
 * the tenancies module claims a room through claimVacantRoom() instead of
 * changing the Room model directly.
 */
export { housesRouter, roomsRouter } from './houses.routes.js';
export { findHouseOrThrow, registerHouseDeleteGuard } from './houses.service.js';
export { meterRate, roomHasMeter } from './meter.js';
export { claimVacantRoom, countHousesAndRooms, getRoomWithHouse, releaseRoom, setRoomNotice } from './rooms.service.js';
