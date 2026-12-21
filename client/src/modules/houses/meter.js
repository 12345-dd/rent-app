/**
 * Same rule as the server (houses/meter.js): a room has a meter that is read
 * for its bill in a submeter house, or when it is an "own meter" room of a
 * shared house. Its electricity = (reading now − previous) × rate per unit.
 */
export function roomHasMeter(house, room) {
  return house?.electricityType === 'submeter' || (house?.electricityType === 'shared' && Boolean(room?.ownMeter));
}

/**
 * Same rule as the server: the price of one unit on this room's meter, in
 * paise. Submeter house: the house rate. Own-meter room: its own rate.
 */
export function meterRate(house, room) {
  if (house?.electricityType === 'submeter') return house.ratePerUnit ?? 0;
  if (roomHasMeter(house, room)) return room.ratePerUnit ?? 0;
  return 0;
}
