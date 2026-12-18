import { AppError } from '../../shared/errors/AppError.js';
import { toMatchKey } from '../../shared/utils/text.js';
import { findHouseOrThrow } from './houses.service.js';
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

/** Rooms of one house, by floor, then by name naturally ("Room 2" before "Room 10"). */
export async function listRoomsByHouse(houseId) {
  await findHouseOrThrow(houseId);
  return Room.find({ house: houseId })
    .collation({ locale: 'en', numericOrdering: true })
    .sort({ floor: 1, name: 1 });
}

export async function createRoom(data) {
  const house = await findHouseOrThrow(data.house);
  if (house.type === 'flat') {
    throw AppError.conflict('A flat has only one unit. Edit the flat instead of adding a room.');
  }
  // New rooms always start empty; status changes only through move-in.
  const room = new Room({ ...data, nameKey: toMatchKey(data.name), status: 'vacant' });
  return saveRoom(room);
}

export async function updateRoom(id, changes) {
  const room = await Room.findById(id);
  if (!room) throw AppError.notFound('Room not found');

  room.set(changes);
  if (changes.name) room.nameKey = toMatchKey(changes.name);
  return saveRoom(room);
}
