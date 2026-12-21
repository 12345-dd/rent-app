/**
 * Does this room have a meter that is read for its bill? Every room of a
 * submeter house does, and in a shared house a room marked "own meter"
 * (usually the ground floor). Its electricity is then
 * (reading now − previous reading) × meterRate(house, room).
 */
export function roomHasMeter(house, room) {
  return house?.electricityType === 'submeter' || (house?.electricityType === 'shared' && Boolean(room?.ownMeter));
}

/**
 * The price of one unit on this room's own meter, in paise: the house rate in
 * a submeter house, the room's own rate for an own-meter room in a shared
 * house (there the house rate is the main meter's). 0 if it has no meter.
 */
export function meterRate(house, room) {
  if (house?.electricityType === 'submeter') return house.ratePerUnit ?? 0;
  if (roomHasMeter(house, room)) return room.ratePerUnit ?? 0;
  return 0;
}
