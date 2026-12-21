import { AppError } from '../../shared/errors/AppError.js';
import { toMatchKey } from '../../shared/utils/text.js';
import { findHouseOrThrow } from './houses.service.js';
import { House } from './house.model.js';
import { Room } from './room.model.js';

async function saveRoom(room) {
  try {
    return await room.save();
  } catch (err) {
    if (err?.code === 11000) {
      throw AppError.conflict(`This house already has a room named "${room.name}"`);
    }
    throw err;
  }
}

/**
 * Rooms of one house, by floor, then by name naturally ("Room 2" before "Room 10").
 * An occupied room includes who lives there (currentTenancy + its tenant), so
 * the rooms grid can show it without one request per room.
 */
export async function listRoomsByHouse(houseId) {
  await findHouseOrThrow(houseId);
  return Room.find({ house: houseId })
    .collation({ locale: 'en', numericOrdering: true })
    .sort({ floor: 1, name: 1 })
    .populate({
      path: 'currentTenancy',
      select: 'tenant rent startDate status isExisting',
      populate: { path: 'tenant', select: 'name phone members' },
    });
}

/** A room and its house, for the move-in checks. Throws 404 if either is missing. */
export async function getRoomWithHouse(roomId) {
  const room = await Room.findById(roomId).populate('house');
  if (!room || !room.house) throw AppError.notFound('Room not found');
  return { room, house: room.house };
}

/**
 * Marks a vacant room as occupied by `tenancyId`.
 *
 * The filter `{ status: 'vacant', currentTenancy: null }` and the update are
 * one atomic database operation. If two people press "Move in" on the same
 * room at the same moment, only one update matches; the other gets a 409
 * instead of two families being put in one room.
 */
export async function claimVacantRoom(roomId, tenancyId, session) {
  const result = await Room.updateOne(
    { _id: roomId, status: 'vacant', currentTenancy: null },
    { $set: { status: 'occupied', currentTenancy: tenancyId } },
    { session },
  );
  if (result.matchedCount === 0) {
    throw AppError.conflict('This room already has a tenant. Refresh the page and try again.');
  }
}

/**
 * Notice given (onNotice = true) or taken back (false). Only touches the room
 * if it still belongs to this tenancy, so a stale request can't change
 * another family's room.
 */
export async function setRoomNotice(roomId, tenancyId, onNotice, session) {
  const result = await Room.updateOne(
    { _id: roomId, currentTenancy: tenancyId },
    { $set: { status: onNotice ? 'notice' : 'occupied' } },
    { session },
  );
  if (result.matchedCount === 0) throw AppError.conflict('This room no longer belongs to this family');
}

/** Move-out: the room is empty again and ready for the next family. */
export async function releaseRoom(roomId, tenancyId, session) {
  const result = await Room.updateOne(
    { _id: roomId, currentTenancy: tenancyId },
    { $set: { status: 'vacant', currentTenancy: null } },
    { session },
  );
  if (result.matchedCount === 0) throw AppError.conflict('This room no longer belongs to this family');
}

/**
 * Only an own-meter room in a shared house has its own rate; every other
 * room stores 0 (a submeter house uses the house rate). An own-meter room
 * must have a rate, or its bill can't be worked out.
 */
function checkRoomRate(room, house) {
  if (house.electricityType === 'shared' && room.ownMeter) {
    if (!(room.ratePerUnit > 0)) throw AppError.badRequest("Enter the rate per unit for this room's own meter");
  } else {
    room.ratePerUnit = 0;
  }
}

export async function createRoom(data) {
  const house = await findHouseOrThrow(data.house);
  if (house.type === 'flat') {
    throw AppError.conflict('A flat has only one unit. Edit the flat instead of adding a room.');
  }
  // New rooms always start empty; status changes only through move-in.
  const room = new Room({ ...data, nameKey: toMatchKey(data.name), status: 'vacant' });
  checkRoomRate(room, house);
  return saveRoom(room);
}

export async function updateRoom(id, changes) {
  const room = await Room.findById(id);
  if (!room) throw AppError.notFound('Room not found');

  room.set(changes);
  if (changes.name) room.nameKey = toMatchKey(changes.name);
  // Checked on the merged result, so ticking "own meter" without a rate fails too.
  checkRoomRate(room, await findHouseOrThrow(room.house));
  return saveRoom(room);
}

/** Dashboard: how many houses and rooms, and rooms by status (vacant / occupied / notice). */
export async function countHousesAndRooms() {
  const [houses, byStatus] = await Promise.all([
    House.countDocuments(),
    Room.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  const count = (status) => byStatus.find((row) => row._id === status)?.count ?? 0;
  return {
    houses,
    rooms: { total: byStatus.reduce((s, row) => s + row.count, 0), vacant: count('vacant'), occupied: count('occupied') + count('notice') },
  };
}
