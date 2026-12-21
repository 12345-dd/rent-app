import mongoose from 'mongoose';
import { AppError } from '../../shared/errors/AppError.js';
import { runInTransaction } from '../../shared/db/transaction.js';
import { detectFileType } from '../../shared/http/upload.js';
import { deleteFile, openFile, saveFile } from '../../shared/storage/privateFiles.js';
import { addDaysISO, dateToISO, isoToDate, rentMonthStart, todayISO } from '../../shared/utils/date.js';
import { claimVacantRoom, getRoomWithHouse, releaseRoom, roomHasMeter, setRoomNotice } from '../houses/index.js';
import { Tenancy } from './tenancy.model.js';
import { Tenant } from './tenant.model.js';

const ID_PROOF_FOLDER = 'id-proofs';

/** Saves an uploaded ID photo to private storage; returns what the Tenant stores. */
async function storeIdFile(file) {
  if (!file) return null;
  const { extension, mimeType } = detectFileType(file.buffer);
  const key = await saveFile(ID_PROOF_FOLDER, file.buffer, extension);
  return { key, mimeType, size: file.size, uploadedAt: new Date() };
}

/** What the API returns for one tenancy: tenant, room, house and names of who did what. */
function findTenancyDetail(filter) {
  return Tenancy.findOne(filter)
    .populate('tenant')
    .populate({ path: 'room', select: 'name floor meterNumber ownMeter ratePerUnit' })
    .populate({ path: 'house', select: 'name type electricityType ratePerUnit' })
    .populate({ path: 'deposit.receivedBy', select: 'name' })
    .populate({ path: 'createdBy', select: 'name' })
    .populate({ path: 'settlement.settledBy', select: 'name' });
}

export async function getTenancy(id) {
  const tenancy = await findTenancyDetail({ _id: id });
  if (!tenancy) throw AppError.notFound('Tenancy not found');
  return tenancy;
}

/**
 * Move-in: creates the Tenant and the Tenancy and marks the room occupied.
 *
 * All three writes run in ONE transaction. Without it, a failure halfway
 * (say the room was just taken by someone else) could leave a tenancy that
 * points at a room which isn't marked occupied, or the other way round.
 * With it, either everything is saved or nothing is.
 */
export async function moveIn(input, file, user) {
  const { room, house } = await getRoomWithHouse(input.room);
  if (room.status !== 'vacant') {
    throw AppError.conflict(`${room.name} already has a tenant`);
  }

  // A starting reading only makes sense if the room has its own meter.
  const hasMeter = roomHasMeter(house, room);
  if (hasMeter && input.startMeterReading === null) {
    throw AppError.badRequest('Enter the starting meter reading');
  }

  const deposit = input.isExisting
    ? {
        amount: input.deposit.amount,
        mode: input.deposit.mode,
        receivedOn: input.deposit.receivedOn && isoToDate(input.deposit.receivedOn),
        receivedBy: null,
        receivedBeforeApp: true,
      }
    : {
        amount: input.deposit.amount,
        // With no deposit there is no payment to describe.
        mode: input.deposit.amount > 0 ? input.deposit.mode : null,
        receivedOn: input.deposit.amount > 0 ? isoToDate(input.deposit.receivedOn) : null,
        receivedBy: input.deposit.amount > 0 ? user.id : null,
        receivedBeforeApp: false,
      };

  // The file is saved first (the database can't roll back a file), and
  // deleted again below if the database part fails.
  const idFile = await storeIdFile(file);

  // Creating the id up front lets the room point at the tenancy in the same transaction.
  const tenancyId = new mongoose.Types.ObjectId();

  try {
    await runInTransaction(async (session) => {
      // Claim the room first: if it was taken a moment ago, we stop before creating anything.
      await claimVacantRoom(room._id, tenancyId, session);

      const [tenant] = await Tenant.create(
        [{ ...input.tenant, idProof: { ...input.tenant.idProof, file: idFile }, createdBy: user.id }],
        { session },
      );

      await Tenancy.create(
        [
          {
            _id: tenancyId,
            room: room._id,
            house: house._id,
            tenant: tenant._id,
            isExisting: input.isExisting,
            originalMoveInDate: input.isExisting && input.originalMoveInDate ? isoToDate(input.originalMoveInDate) : null,
            // Existing family: from the rent month running now, counted from the day they moved in.
            startDate: isoToDate(input.isExisting ? rentMonthStart(input.originalMoveInDate) : input.startDate),
            rent: input.rent,
            dueDay: input.dueDay,
            noticePeriodDays: input.noticePeriodDays,
            startMeterReading: hasMeter ? input.startMeterReading : null,
            openingBalance: input.isExisting ? input.openingBalance : 0,
            deposit,
            createdBy: user.id,
          },
        ],
        { session },
      );
    });
  } catch (err) {
    await deleteFile(idFile?.key);
    throw err;
  }

  return getTenancy(tenancyId);
}

/**
 * Tenancies with the given statuses, sorted by house, then floor, then room
 * name ("Room 2" before "Room 10").
 */
export async function listTenancies({ status }) {
  const tenancies = await Tenancy.find({ status: { $in: status } })
    .populate({ path: 'tenant', select: 'name phone members' })
    .populate({ path: 'room', select: 'name floor' })
    .populate({ path: 'house', select: 'name type' });

  const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  return tenancies.sort(
    (a, b) =>
      collator.compare(a.house?.name ?? '', b.house?.name ?? '') ||
      (a.room?.floor ?? 0) - (b.room?.floor ?? 0) ||
      collator.compare(a.room?.name ?? '', b.room?.name ?? ''),
  );
}

/**
 * Updates a family's details (e.g. an existing tenant's details filled in
 * later) and/or replaces the ID photo. The old photo is deleted only after
 * the new one is saved, so a failure never leaves the tenant without one.
 */
export async function updateTenant(id, changes, file) {
  const tenant = await Tenant.findById(id);
  if (!tenant) throw AppError.notFound('Tenant not found');
  if (Object.keys(changes).length === 0 && !file) {
    throw AppError.badRequest('Nothing to update');
  }

  const oldFileKey = file ? tenant.idProof?.file?.key : null;
  const newFile = await storeIdFile(file);

  const { idProof, ...rest } = changes;
  tenant.set(rest);
  if (idProof) {
    tenant.idProof.type = idProof.type;
    tenant.idProof.last4 = idProof.last4;
  }
  if (newFile) tenant.idProof.file = newFile;

  try {
    await tenant.save();
  } catch (err) {
    await deleteFile(newFile?.key);
    throw err;
  }
  await deleteFile(oldFileKey);
  return tenant;
}

/** The ID photo of a tenant, for streaming to a logged-in user. */
export async function getIdProofFile(tenantId) {
  const tenant = await Tenant.findById(tenantId).select('idProof.file');
  const file = tenant?.idProof?.file;
  if (!file) throw AppError.notFound('No ID proof photo uploaded');

  const opened = await openFile(file.key);
  if (!opened) throw AppError.notFound('The ID proof file is missing');
  return { ...opened, mimeType: file.mimeType };
}

/**
 * Used by the houses module before a house is deleted: a room that ever had a
 * tenant keeps their records (and later their bills and payments), so the
 * house can't be deleted.
 */
export async function assertNoTenancyHistory(roomIds) {
  const count = await Tenancy.countDocuments({ room: { $in: roomIds } });
  if (count > 0) {
    throw AppError.conflict(
      "This house has tenant records (current or past), so it can't be deleted. Their history must be kept.",
    );
  }
}

/**
 * Everyone living in a house now (active or on notice), with what billing
 * needs: the tenant's name and family size, and the room.
 */
export function listOpenTenanciesInHouse(houseId) {
  return Tenancy.find({ house: houseId, status: { $in: ['active', 'notice'] } })
    .populate({ path: 'tenant', select: 'name members' })
    .populate({ path: 'room', select: 'name floor ownMeter ratePerUnit' });
}

/** Every current tenancy (active or on notice) in all houses. Used by billing. */
export function listOpenTenancies() {
  return Tenancy.find({ status: { $in: ['active', 'notice'] } })
    .populate({ path: 'tenant', select: 'name' })
    .populate({ path: 'room', select: 'name floor' })
    .populate({ path: 'house', select: 'name' });
}

// Checks other modules add before a tenancy's start may move, so this module
// doesn't need to know about them (billing adds "no bills yet").
const startChangeGuards = [];

/** Billing registers here: `guard(tenancyId)` throws if the start can't move any more. */
export function registerTenancyStartGuard(guard) {
  startChangeGuards.push(guard);
}

/**
 * PATCH /api/tenancies/:id: change rent, due day, notice period, start date,
 * starting meter reading or old dues.
 *
 * Rent, due day and notice period apply to bills made from now on; bills
 * already made keep their amounts. The start date and starting meter reading
 * decide what the first bill covers, so they can change only while the family
 * has no bills (otherwise the old bills would cover the wrong dates).
 */
export async function updateTenancy(id, changes) {
  const tenancy = await Tenancy.findById(id)
    .populate({ path: 'house', select: 'electricityType' })
    .populate({ path: 'room', select: 'ownMeter' });
  if (!tenancy) throw AppError.notFound('Tenancy not found');
  if (tenancy.status === 'closed') throw AppError.conflict('This family has moved out; its terms can no longer change');

  if (changes.startDate !== undefined) {
    if (tenancy.isExisting && changes.startDate > todayISO()) {
      throw AppError.badRequest('The app start date cannot be in the future');
    }
    if (tenancy.originalMoveInDate && changes.startDate < dateToISO(tenancy.originalMoveInDate)) {
      throw AppError.badRequest('The app start date cannot be before the day they first moved in');
    }
  }
  if (changes.openingBalance !== undefined && !tenancy.isExisting) {
    throw AppError.badRequest('Old dues are only for families who lived here before the app');
  }
  if (changes.startMeterReading !== undefined) {
    if (!roomHasMeter(tenancy.house, tenancy.room)) throw AppError.badRequest('This room has no meter of its own');
    if (changes.startMeterReading === null) throw AppError.badRequest('Enter the starting meter reading');
  }

  const movesStart =
    (changes.startDate !== undefined && changes.startDate !== dateToISO(tenancy.startDate)) ||
    (changes.startMeterReading !== undefined && changes.startMeterReading !== tenancy.startMeterReading);
  if (movesStart) {
    for (const guard of startChangeGuards) await guard(tenancy._id);
  }

  const { startDate, ...rest } = changes;
  tenancy.set(rest);
  if (startDate !== undefined) tenancy.startDate = isoToDate(startDate);
  await tenancy.save();
  return getTenancy(id);
}

/**
 * POST /tenancies/:id/notice: the family has said they will leave.
 * Their last day is notice date + notice period unless one is given, and the
 * room shows "notice". Sending it again changes the dates.
 * Tenancy and room change together, in one transaction.
 */
export async function giveNotice(id, { noticeDate, lastDate }) {
  const tenancy = await Tenancy.findById(id);
  if (!tenancy) throw AppError.notFound('Tenancy not found');
  if (tenancy.status === 'closed') throw AppError.conflict('This family has already moved out');
  if (noticeDate < dateToISO(tenancy.startDate)) {
    throw AppError.badRequest(`The notice date can't be before ${tenancy.isExisting ? 'the app start date' : 'the move-in date'}`);
  }

  await runInTransaction(async (session) => {
    tenancy.status = 'notice';
    tenancy.noticeDate = isoToDate(noticeDate);
    tenancy.lastDate = isoToDate(lastDate ?? addDaysISO(noticeDate, tenancy.noticePeriodDays));
    await tenancy.save({ session });
    await setRoomNotice(tenancy.room, tenancy._id, true, session);
  });
  return getTenancy(id);
}

/** DELETE /tenancies/:id/notice: the family is staying after all. */
export async function cancelNotice(id) {
  const tenancy = await Tenancy.findById(id);
  if (!tenancy) throw AppError.notFound('Tenancy not found');
  if (tenancy.status !== 'notice') throw AppError.conflict('This family is not on notice');

  await runInTransaction(async (session) => {
    tenancy.status = 'active';
    tenancy.noticeDate = null;
    tenancy.lastDate = null;
    await tenancy.save({ session });
    await setRoomNotice(tenancy.room, tenancy._id, false, session);
  });
  return getTenancy(id);
}

/**
 * Used by the move-out module, inside its transaction: closes the tenancy
 * with its settlement and empties the room. The status filter makes a second
 * "Confirm" (or two people at once) fail instead of settling twice.
 */
export async function closeTenancy(tenancy, settlement, session) {
  const result = await Tenancy.updateOne(
    { _id: tenancy._id, status: { $in: ['active', 'notice'] } },
    { $set: { status: 'closed', lastDate: settlement.moveOutDate, settlement } },
    { session },
  );
  if (result.matchedCount === 0) throw AppError.conflict('This family has already moved out');
  await releaseRoom(tenancy.room._id ?? tenancy.room, tenancy._id, session);
}

/**
 * Used by billing when an existing family's month before the app start is
 * billed ("was November paid?"): their start moves back to `toISO`, so that
 * month is an ordinary rent month. Only if the start is still `fromISO`, so
 * two people doing this at once can't move it twice.
 */
export async function moveStartEarlier(tenancyId, fromISO, toISO, session) {
  const result = await Tenancy.updateOne(
    { _id: tenancyId, isExisting: true, startDate: isoToDate(fromISO) },
    { $set: { startDate: isoToDate(toISO) } },
    { session },
  );
  if (result.matchedCount !== 1) {
    throw AppError.conflict('A family\'s start date just changed. Refresh the page and try again.');
  }
}
