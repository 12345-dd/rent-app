/**
 * Public API of the houses module (houses + rooms).
 * The tenancies module uses the queries and labels below for the move-in page.
 */
export { ELECTRICITY_LABEL, floorLabel } from './constants';
export { HouseDetailPage } from './pages/HouseDetailPage';
export { HousesPage } from './pages/HousesPage';
export { useHouse, useHouses, useRooms } from './queries';
export { meterRate, roomHasMeter } from './meter';
