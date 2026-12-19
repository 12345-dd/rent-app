import { AppError } from '../../shared/errors/AppError.js';
import { runInTransaction } from '../../shared/db/transaction.js';
import { toMatchKey } from '../../shared/utils/text.js';
import { House } from './house.model.js';
import { Room } from './room.model.js';

const EMPTY_COUNTS = { total: 0, vacant: 0, occupied: 0, notice: 0 };

/**
 * Counts rooms per house and status in a single database query, e.g.
 *   { "<houseId>": { total: 5, vacant: 1, occupied: 3, notice: 1 } }
 */
async function roomCountsByHouse(houseIds) {
  const rows = await Room.aggregate([
    { $match: { house: { $in: houseIds } } },
    { $group: { _id: { house: '$house', status: '$status' }, count: { $sum: 1 } } },
  ]);

  const counts = {};
  for (const { _id, count } of rows) {
    const key = _id.house.toString();
    counts[key] ??= { ...EMPTY_COUNTS };
    counts[key][_id.status] = count;
    counts[key].total += count;
  }
  return counts;
}

function withCounts(house, counts) {
  return { ...house.toJSON(), roomCounts: counts[house._id.toString()] ?? { ...EMPTY_COUNTS } };
}

/**
 * Submeter and shared houses need a rate (shared: for rooms with their own
 * meter). With electricity not billed the rate is not used, so it is stored as 0.
 */
function normaliseElectricity(data) {
  if (data.electricityType === 'none') {
    return { ...data, ratePerUnit: 0 };
  }
  return data;
}

function assertValidElectricity(house) {
  if (house.type === 'flat' && house.electricityType === 'shared') {
    throw AppError.badRequest(
      "A flat has one unit, so electricity can't be shared. Choose submeter or not billed.",
    );
  }
  if (house.electricityType !== 'none' && !(house.ratePerUnit > 0)) {
    throw AppError.badRequest('Enter the rate per unit');
  }
}

/** Turns the unique-index error into a message the user understands. */
async function saveHouse(house, session) {
  try {
    return await house.save({ session });
  } catch (err) {
    if (err?.code === 11000) {
      throw AppError.conflict(`A house named "${house.name}" already exists`);
    }
    throw err;
  }
}

export async function findHouseOrThrow(id) {
  const house = await House.findById(id);
  if (!house) throw AppError.notFound('House not found');
  return house;
}

/** All houses, A→Z, each with its room counts. */
export async function listHouses() {
  const houses = await House.find()
    .collation({ locale: 'en', numericOrdering: true })
    .sort({ name: 1 });
  const counts = await roomCountsByHouse(houses.map((h) => h._id));
  return houses.map((house) => withCounts(house, counts));
}

export async function getHouse(id) {
  const house = await findHouseOrThrow(id);
  const counts = await roomCountsByHouse([house._id]);
  return withCounts(house, counts);
}

/**
 * Creates a house. A flat is created together with its one unit (a room
 * named "Flat"), in one transaction, so a flat never exists without it.
 */
export async function createHouse({ flat, ...data }) {
  const house = new House({ ...normaliseElectricity(data), nameKey: toMatchKey(data.name) });
  assertValidElectricity(house);

  if (house.type !== 'flat') {
    await saveHouse(house);
    return withCounts(house, {});
  }

  await runInTransaction(async (session) => {
    await saveHouse(house, session);
    await Room.create(
      [{ ...flat, house: house._id, name: 'Flat', nameKey: 'flat', floor: 0, status: 'vacant' }],
      { session },
    );
  });
  return getHouse(house._id);
}

export async function updateHouse(id, changes) {
  const house = await findHouseOrThrow(id);
  house.set(normaliseElectricity(changes));
  if (changes.name) house.nameKey = toMatchKey(changes.name);
  // Checked on the merged result, so switching to submeter without a rate fails too.
  assertValidElectricity(house);
  await saveHouse(house);
  return getHouse(id);
}

/**
 * Checks other modules register to stop a house from being deleted.
 * Each is `async (roomIds) => {}` and throws an AppError to refuse.
 *
 * Why not import the Tenancy model here? The tenancies module already depends
 * on this module (to claim rooms). If houses also imported tenancies, the two
 * would depend on each other in a circle. With a registered check, the
 * dependency only points one way: tenancies -> houses.
 */
const deleteGuards = [];

export function registerHouseDeleteGuard(guard) {
  deleteGuards.push(guard);
}

/**
 * Deletes a house and its rooms, only while nobody lives there.
 * Both deletes run in one transaction, so we never end up with rooms whose
 * house is gone.
 */
export async function deleteHouse(id) {
  const house = await findHouseOrThrow(id);

  // Occupied and on-notice rooms both have a tenant living there.
  const lived = await Room.countDocuments({ house: house._id, status: { $ne: 'vacant' } });
  if (lived > 0) {
    throw AppError.conflict(
      `This house still has ${lived} room${lived === 1 ? '' : 's'} with tenants. Move them out first.`,
    );
  }
  // Other modules can veto the delete, e.g. tenancies: a room with past
  // tenants keeps their bills and payments, which must not be orphaned.
  const roomIds = await Room.find({ house: house._id }).distinct('_id');
  for (const guard of deleteGuards) await guard(roomIds);

  await runInTransaction(async (session) => {
    await Room.deleteMany({ house: house._id }, { session });
    await House.deleteOne({ _id: house._id }, { session });
  });
  return { _id: house._id };
}
