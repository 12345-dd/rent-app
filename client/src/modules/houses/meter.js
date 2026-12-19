/**
 * Same rule as the server (houses/meter.js): a room has a meter that is read
 * for its bill in a submeter house, or when it is an "own meter" room of a
 * shared house. Its electricity = (reading now − previous) × rate per unit.
 */
export function roomHasMeter(house, room) {
  return house?.electricityType === 'submeter' || (house?.electricityType === 'shared' && Boolean(room?.ownMeter));
}
