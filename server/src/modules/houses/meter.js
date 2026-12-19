/**
 * Does this room have a meter that is read for its bill? Every room of a
 * submeter house does, and in a shared house a room marked "own meter"
 * (usually the ground floor). Its electricity is then
 * (reading now − previous reading) × the house's rate per unit.
 */
export function roomHasMeter(house, room) {
  return house?.electricityType === 'submeter' || (house?.electricityType === 'shared' && Boolean(room?.ownMeter));
}
