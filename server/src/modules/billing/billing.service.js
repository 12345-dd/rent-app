import { AppError } from '../../shared/errors/AppError.js';
import { runInTransaction } from '../../shared/db/transaction.js';
import { addMonths, dateToISO, isoToDate, monthLabel, monthOfISO, todayISO } from '../../shared/utils/date.js';
import { findHouseOrThrow, meterRate, roomHasMeter } from '../houses/index.js';
import { listOpenTenancies, listOpenTenanciesInHouse, moveStartEarlier } from '../tenancies/index.js';
import { Bill } from './bill.model.js';
import {
  billingPeriod,
  billTotal,
  dueDateISO,
  firstBillableMonth,
  mainMeterBill,
  missingBillMonths,
  periodLabel,
  rentLine,
  shortDay,
  sharedLines,
  startOneMonthEarlier,
  submeterLine,
} from './billing.calc.js';
import { reserveNumbers } from './counter.model.js';
import { MainMeterReading } from './mainMeterReading.model.js';
import { MeterReading } from './meterReading.model.js';

const sumTotals = (bills) => bills.reduce((sum, bill) => sum + bill.total, 0);

/** "Room 2" before "Room 10", ground floor first. */
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const byRoom = (a, b) => a.room.floor - b.room.floor || collator.compare(a.room.name, b.room.name);

/** The reading the next bill starts from: last month's bill reading, or the move-in reading. */
async function previousReading(tenancy, month) {
  const last = await MeterReading.findOne({ tenancy: tenancy._id, month: { $lt: month } }).sort({ month: -1 });
  return last ? last.reading : tenancy.startMeterReading;
}

/**
 * Shared houses: the main meter readings around `month`.
 *  - previous: the reading this month's main bill starts from (the last
 *    saved main reading; null if none yet, then it is typed at billing)
 *  - current:  this month's reading, if some bills of this month were already
 *    made with it (then it is reused, so every family's share is the same)
 *  - next:     the earliest later reading, if any (this month's can't be above it)
 */
async function mainReadings(house, month) {
  const [before, current, after] = await Promise.all([
    MainMeterReading.findOne({ house: house._id, month: { $lt: month } }).sort({ month: -1 }),
    MainMeterReading.findOne({ house: house._id, month }),
    MainMeterReading.findOne({ house: house._id, month: { $gt: month } }).sort({ month: 1 }),
  ]);
  return {
    // Bills already made this month: the same start as theirs.
    previous: current ? current.previous : before ? before.reading : null,
    current: current ? current.reading : null,
    next: after ? after.reading : null,
  };
}

function summarise(tenancy) {
  return {
    tenancy: tenancy._id,
    room: {
      _id: tenancy.room._id,
      name: tenancy.room.name,
      floor: tenancy.room.floor,
      ownMeter: Boolean(tenancy.room.ownMeter),
      ratePerUnit: tenancy.room.ratePerUnit ?? 0,
    },
    tenant: { _id: tenancy.tenant._id, name: tenancy.tenant.name },
    people: tenancy.tenant.members.length + 1, // the head of the family counts too
    rent: tenancy.rent,
    dueDay: tenancy.dueDay,
  };
}

/**
 * Sorts a house's current tenancies for `month` into:
 *  - billable:    can be billed now
 *  - billed:      already have a bill for this month
 *  - notBillable: can't be billed for this month, with the reason
 */
async function loadSheet(houseId, month, today = todayISO()) {
  const house = await findHouseOrThrow(houseId);
  const tenancies = (await listOpenTenanciesInHouse(house._id)).sort(byRoom);
  const ids = tenancies.map((t) => t._id);

  const [bills, laterBills, earlierBills] = await Promise.all([
    Bill.find({ house: house._id, month }).populate({ path: 'tenancy', select: 'tenant', populate: { path: 'tenant', select: 'name' } }).populate({ path: 'room', select: 'name floor' }),
    Bill.find({ tenancy: { $in: ids }, month: { $gt: month } }).select('tenancy month'),
    // Latest bill before this month, per tenancy: to spot a month that was skipped.
    Bill.aggregate([
      { $match: { tenancy: { $in: ids }, month: { $lt: month } } },
      { $group: { _id: '$tenancy', month: { $max: '$month' } } },
    ]),
  ]);
  const billedIds = new Set(bills.map((b) => String(b.tenancy._id)));
  const lastBilledBefore = new Map(earlierBills.map((row) => [String(row._id), row.month]));

  const billable = [];
  const notBillable = [];
  for (const tenancy of tenancies) {
    if (billedIds.has(String(tenancy._id))) continue;
    const startISO = dateToISO(tenancy.startDate);
    const first = firstBillableMonth({ isExisting: tenancy.isExisting, startISO });
    const later = laterBills.find((b) => String(b.tenancy) === String(tenancy._id));
    // Bills are made month by month. Billing November while October was never
    // billed would make October impossible to bill later (see `later` above).
    const lastBefore = lastBilledBefore.get(String(tenancy._id));
    const nextDue = lastBefore ? addMonths(lastBefore, 1) : first;
    const period = month >= first ? billingPeriod({ startISO, month }) : null;

    const catchUp = month < first && catchUpStart({ tenancy, month, first, startISO, hasLaterBill: Boolean(later), today });
    if (catchUp) {
      // An existing family who lived here in the month before their app
      // start: that month can be billed now (paid already, or not).
      billable.push({
        ...summarise(tenancy),
        doc: tenancy,
        startISO: catchUp,
        period: billingPeriod({ startISO: catchUp, month }),
        // No meter reading is known from before the app, so no units this month.
        previousReading: null,
        catchUp: { appStart: startISO, newStart: catchUp },
      });
    } else if (month < first) {
      notBillable.push({
        ...summarise(tenancy),
        reason: tenancy.isExisting
          ? `In the app from ${startISO}, so bills start from ${monthLabel(first)}. Older dues are in the opening balance`
          : `Moves in on ${startISO}, so bills start from ${monthLabel(first)}`,
      });
    } else if (later) {
      notBillable.push({ ...summarise(tenancy), reason: `Already billed for ${monthLabel(later.month)}, a later month` });
    } else if (nextDue < month) {
      notBillable.push({ ...summarise(tenancy), reason: `Make the ${monthLabel(nextDue)} bill first` });
    } else if (tenancy.lastDate && period.to > dateToISO(tenancy.lastDate)) {
      // On notice and leaving during this rent month: the part they stay is
      // charged in the final bill at move-out, pro-rated by days.
      notBillable.push({
        ...summarise(tenancy),
        reason: `Leaving on ${shortDay(dateToISO(tenancy.lastDate))}. This month goes in the final bill at move-out`,
      });
    } else if (period.next > today) {
      // Rent is paid once the rent month is complete (joined 6 Nov -> 6 Dec).
      notBillable.push({
        ...summarise(tenancy),
        reason: `Rent month ${periodLabel(period)} is not complete yet. Bill from ${shortDay(period.next)}`,
      });
    } else {
      billable.push({
        ...summarise(tenancy),
        doc: tenancy,
        startISO,
        period,
        previousReading: roomHasMeter(house, tenancy.room) ? await previousReading(tenancy, month) : null,
      });
    }
  }

  bills.sort((a, b) => a.room.floor - b.room.floor || collator.compare(a.room.name, b.room.name));
  // Shared-meter houses: everyone who used the main meter in this month,
  // billed now or not. The main bill is divided between all of them.
  const mainMeter =
    house.electricityType === 'shared'
      ? tenancies
          .filter((t) => !t.room.ownMeter && livedThereIn(t, month))
          .map((t) => {
            const id = String(t._id);
            const waiting = notBillable.find((row) => String(row.tenancy) === id);
            return {
              ...summarise(t),
              // 'now' = billed in this batch, 'billed' = bill already made, 'later' = not billed (reason says why)
              status: billable.some((row) => String(row.tenancy) === id) ? 'now' : billedIds.has(id) ? 'billed' : 'later',
              reason: waiting?.reason ?? null,
            };
          })
      : [];

  const mainReading = house.electricityType === 'shared' ? await mainReadings(house, month) : null;
  return { house, month, billable, billed: bills, notBillable, mainMeter, mainReading };
}

/**
 * The new start date if this existing family can be billed for `month`, the
 * month just before their app start; otherwise null. Not if they have bills
 * already, if they really moved in later (original move-in date), if they
 * leave during it, or if that rent month is not over yet.
 */
function catchUpStart({ tenancy, month, first, startISO, hasLaterBill, today }) {
  if (!tenancy.isExisting || hasLaterBill || month !== addMonths(first, -1)) return null;
  const newStart = startOneMonthEarlier(startISO);
  if (tenancy.originalMoveInDate && dateToISO(tenancy.originalMoveInDate) > newStart) return null;
  const period = billingPeriod({ startISO: newStart, month });
  if (tenancy.lastDate && period.to > dateToISO(tenancy.lastDate)) return null;
  if (period.next > today) return null;
  return newStart;
}

/**
 * Did this family live in the house during `month`? A family that moved in
 * later did not. One that was here before the app did, even when the app
 * started after that month, unless their original move-in date is later.
 */
function livedThereIn(tenancy, month) {
  if (!tenancy.isExisting) return monthOfISO(dateToISO(tenancy.startDate)) <= month;
  // An existing family's real move-in date, when it was entered, decides it.
  return !tenancy.originalMoveInDate || monthOfISO(dateToISO(tenancy.originalMoveInDate)) <= month;
}

/** GET /billing/sheet: what the billing screen shows before anything is typed. */
export async function getSheet({ house: houseId, month }) {
  const { house, billable, billed, notBillable, mainMeter, mainReading } = await loadSheet(houseId, month);
  return {
    mainMeter: mainMeter.map(({ tenancy, room, tenant, people, status }) => ({ tenancy, room, tenant, people, status })),
    // Shared houses: { previous, current } main meter readings (see mainReadings).
    mainReading: mainReading && { previous: mainReading.previous, current: mainReading.current },
    house: { _id: house._id, name: house.name, type: house.type, electricityType: house.electricityType, ratePerUnit: house.ratePerUnit },
    month,
    billable: billable.map(({ doc, startISO, ...row }) => ({ ...row, catchUp: row.catchUp ?? null })),
    billed,
    notBillable,
  };
}

/**
 * Works out every bill for the request, without saving anything.
 * Preview and generate both call this, so what is previewed is exactly what
 * is saved. Amounts typed in the browser are never trusted: they are
 * recalculated here from the readings, rents and rates.
 */
async function buildBills(input) {
  const sheet = await loadSheet(input.house, input.month);
  const { house, month } = sheet;
  if (sheet.billable.length === 0) {
    throw AppError.badRequest(`Nobody in ${house.name} can be billed for ${monthLabel(month)}`);
  }

  const known = new Set(sheet.billable.map((row) => String(row.tenancy)));
  const mentioned = [...input.readings, ...input.roomExtras].map((x) => x.tenancy);
  if ([...mentioned, ...input.skip, ...input.catchUp.map((c) => c.tenancy)].some((id) => !known.has(String(id)))) {
    throw AppError.conflict('The list of rooms has changed. Refresh the page and try again.');
  }

  // Families skipped this time get no bill now. On the main meter they still
  // count in the split (their room is lived in), like a family billed later.
  const skipped = new Set(input.skip.map(String));
  const billable = sheet.billable.filter((row) => !skipped.has(String(row.tenancy)));
  if (billable.length === 0) throw AppError.badRequest('Choose at least one family to bill');
  // Every existing family billed for the month before their app start needs "paid already?" answered.
  const paidChoice = new Map(input.catchUp.map((c) => [String(c.tenancy), c.paid]));
  for (const row of billable) {
    if (row.catchUp && !paidChoice.has(String(row.tenancy))) {
      throw AppError.badRequest(`Choose whether ${row.tenant.name}'s ${monthLabel(month)} bill was already paid`);
    }
  }
  const mainMeter = sheet.mainMeter.map((row) =>
    skipped.has(String(row.tenancy)) ? { ...row, status: 'later', reason: 'Skipped this time: no bill made now' } : row,
  );

  // Electricity, by the house's type.
  let electricity = billable.map(() => null);
  // Main-meter shares of families not billed now (they are charged on their own bill, or not at all).
  let unchargedShares = [];
  // The last reading of a room's meter: the app's, else the one typed now.
  const lastReading = (row, entry) => row.previousReading ?? entry?.previous ?? null;
  // The main meter's bill (shared houses), and its reading to save if it is new.
  let mainBill = null;
  let newMainReading = null;
  // A room with its own meter (every room of a submeter house, or an "own
  // meter" room in a shared house): (reading now − previous) × rate per unit
  // (the house rate, or an own-meter room's own rate).
  const meterLine = (row) => {
    // Before the app there is no meter reading to start from: no units this month.
    if (row.catchUp) return null;
    const rate = meterRate(house, row.room);
    if (!(rate > 0)) {
      throw AppError.badRequest(
        house.electricityType === 'submeter'
          ? `Set the rate per unit for ${house.name} first (Houses → ${house.name} → Edit)`
          : `Set the rate per unit of ${row.room.name}'s own meter first (Houses → ${house.name} → edit ${row.room.name})`,
      );
    }
    const entry = input.readings.find((r) => String(r.tenancy) === String(row.tenancy));
    if (!entry) throw AppError.badRequest(`Enter this month's meter reading for ${row.room.name}`);
    // The app's last reading wins; a typed one is used only when the app has none.
    const previous = lastReading(row, entry);
    if (previous === null) throw AppError.badRequest(`Enter the last meter reading for ${row.room.name}`);
    if (entry.reading < previous) {
      throw AppError.badRequest(`${row.room.name}: the reading ${entry.reading} is less than the last reading ${previous}`);
    }
    return submeterLine({ previous, current: entry.reading, ratePerUnit: rate });
  };
  if (house.electricityType === 'submeter') {
    electricity = billable.map(meterLine);
  } else if (house.electricityType === 'shared') {
    // Rooms with their own meter pay their own units. The main meter's bill
    // is (reading now − last reading) × the house rate, divided between EVERY
    // family on the main meter this month (`mainMeter`), and each family
    // billed now gets only its share, so a family billed on another day never
    // pays for someone else.
    let mainLines = [];
    if (billable.some((row) => !row.room.ownMeter)) {
      if (!input.shared) throw AppError.badRequest("Enter the main meter's reading and how to split it");
      const { current, next } = sheet.mainReading;
      // The app's last main reading wins; a typed one is used only when it has none.
      const previous = sheet.mainReading.previous ?? input.shared.previous;
      if (!(house.ratePerUnit > 0)) {
        throw AppError.badRequest(`Set the rate per unit for ${house.name} first (Houses → ${house.name} → Edit)`);
      }
      if (previous === null) throw AppError.badRequest("Enter the main meter's last reading");
      // Some bills of this month were already made: their main reading is reused.
      const reading = current ?? input.shared.reading;
      if (reading === null || reading === undefined) throw AppError.badRequest("Enter the main meter's reading now");
      if (reading < previous) {
        throw AppError.badRequest(`The main meter reading ${reading} is less than the last reading ${previous}`);
      }
      if (next !== null && reading > next) {
        throw AppError.badRequest(`The main meter reading ${reading} is more than a later month's reading ${next}`);
      }
      if (current === null) newMainReading = { reading, previous };
      mainBill = mainMeterBill({ previous, current: reading, ratePerUnit: house.ratePerUnit });
      mainLines = sharedLines({
        total: mainBill.total,
        splitBy: input.shared.splitBy,
        people: mainMeter.map((row) => row.people),
        source: mainBill.label,
      });
      unchargedShares = mainMeter
        .map((row, i) => ({ row, amount: mainLines[i].amount }))
        .filter(({ row }) => row.status === 'later')
        .map(({ row, amount }) => ({ tenancy: row.tenancy, room: row.room, tenant: row.tenant, amount, reason: row.reason }));
    }
    const shareOf = (row) => mainLines[mainMeter.findIndex((m) => String(m.tenancy) === String(row.tenancy))];
    electricity = billable.map((row) => (row.room.ownMeter ? meterLine(row) : shareOf(row)));
  }

  const bills = billable.map((row, i) => {
    const entry = input.readings.find((r) => String(r.tenancy) === String(row.tenancy));
    const reading = entry?.reading ?? null;
    const lines = [
      rentLine({ rent: row.rent, period: row.period }),
      ...(electricity[i] ? [electricity[i]] : []),
      ...input.extras.map(({ label, amount }) => ({ type: 'other', label, amount })),
      ...input.roomExtras
        .filter((x) => String(x.tenancy) === String(row.tenancy))
        .map(({ label, amount }) => ({ type: 'other', label, amount })),
    ];
    return {
      tenancy: row.tenancy,
      room: row.room,
      tenant: row.tenant,
      house: house._id,
      month,
      previousReading: reading === null ? row.previousReading : lastReading(row, entry),
      reading,
      lines,
      total: billTotal(lines),
      dueDate: dueDateISO(month, row.dueDay, row.startISO),
      // Existing family's month before the app: their start moves back, and
      // if it was already paid a payment for the whole bill is recorded too.
      catchUp: row.catchUp ? { ...row.catchUp, paid: paidChoice.get(String(row.tenancy)) } : null,
    };
  });

  return { house, month, bills, unchargedShares, mainBill, newMainReading };
}

/** POST /billing/preview */
export async function previewBills(input) {
  const { house, month, bills, unchargedShares, mainBill } = await buildBills(input);
  return {
    house: { _id: house._id, name: house.name, electricityType: house.electricityType },
    month,
    bills,
    unchargedShares,
    // Shared houses: { previous, current, units, ratePerUnit, total } of the main meter.
    mainBill,
    total: sumTotals(bills),
  };
}

/**
 * POST /billing/generate: saves the bills and this month's meter readings.
 *
 * Both are written in one transaction, so a reading is never saved without
 * its bill (the next month would then start from a reading nobody was billed
 * for). The unique { tenancy, month } index stops a second click, or a second
 * person, from creating the same bill twice.
 */
export async function generateBills(input, user) {
  const { house, month, bills, newMainReading } = await buildBills(input);

  try {
    await runInTransaction(async (session) => {
      // Existing families billed for the month before their app start: move the start back first.
      for (const b of bills.filter((x) => x.catchUp)) {
        await moveStartEarlier(b.tenancy, b.catchUp.appStart, b.catchUp.newStart, session);
      }

      const readings = bills
        .filter((b) => b.reading !== null)
        .map((b) => ({ room: b.room._id, tenancy: b.tenancy, month, reading: b.reading, enteredBy: user.id }));
      if (readings.length) await MeterReading.insertMany(readings, { session });
      if (newMainReading !== null) {
        await MainMeterReading.create([{ house: house._id, month, ...newMainReading, enteredBy: user.id }], { session });
      }

      // Numbered in room order. If the transaction fails the numbers are not
      // used, so (without transactions in dev) a number can be skipped; never repeated.
      const firstNumber = await reserveNumbers('bill', bills.length, session);
      await Bill.insertMany(
        bills.map((b, i) => ({
          number: firstNumber + i,
          tenancy: b.tenancy,
          room: b.room._id,
          house: house._id,
          month,
          lines: b.lines,
          total: b.total,
          dueDate: isoToDate(b.dueDate),
          createdBy: user.id,
        })),
        { session },
      );

      // "Already paid": a payment for the whole bill, so it shows as paid.
      const paid = bills.filter((b) => b.catchUp?.paid && b.total > 0);
      if (paid.length) {
        if (!recordPaidBills) throw new Error('No payment recorder registered');
        await recordPaidBills(
          paid.map((b) => ({
            tenancy: b.tenancy,
            house: house._id,
            amount: b.total,
            // Paid before the app: dated the due day, or today if that is later.
            paidOn: b.dueDate < todayISO() ? b.dueDate : todayISO(),
            note: `${monthLabel(month)} bill, paid before the app`,
          })),
          user,
          session,
        );
      }
    });
  } catch (err) {
    if (err?.code === 11000) {
      throw AppError.conflict(`Some bills for ${monthLabel(month)} were just generated. Refresh to see them.`);
    }
    throw err;
  }

  return { house: house._id, month, count: bills.length, total: sumTotals(bills) };
}

/** GET /bills?month=…&house=…, with the tenant's name and the room. */
export async function listBills({ month, house }) {
  const filter = { month, ...(house && { house }) };
  const bills = await Bill.find(filter)
    .populate({ path: 'tenancy', select: 'tenant', populate: { path: 'tenant', select: 'name' } })
    .populate({ path: 'room', select: 'name floor' })
    .populate({ path: 'house', select: 'name' });
  return bills.sort(
    (a, b) =>
      collator.compare(a.house?.name ?? '', b.house?.name ?? '') ||
      (a.room?.floor ?? 0) - (b.room?.floor ?? 0) ||
      collator.compare(a.room?.name ?? '', b.room?.name ?? ''),
  );
}

/**
 * GET /bills/:id: one bill with everything printed on it: the house, the
 * room, the family and the period it covers.
 */
export async function getBill(id) {
  const bill = await Bill.findById(id)
    .populate({
      path: 'tenancy',
      select: 'tenant startDate dueDay isExisting status',
      populate: { path: 'tenant', select: 'name phone' },
    })
    .populate({ path: 'room', select: 'name floor' })
    .populate({ path: 'house', select: 'name address type' });
  if (!bill) throw AppError.notFound('Bill not found');

  // The rent month this bill covers, e.g. 6 Nov – 5 Dec for someone who joined on 6 November.
  const startISO = bill.tenancy ? dateToISO(bill.tenancy.startDate) : `${bill.month}-01`;
  const { from, to } = billingPeriod({ startISO, month: bill.month });

  // A final bill can end early: the family left before the rent month was over.
  return { ...bill.toJSON(), period: { from, to: bill.endsOn ? dateToISO(bill.endsOn) : to } };
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * GET /billing/overdue: families whose bill was not made although its due
 * date has passed, e.g. on 19 December a November bill that was due on 5 December.
 * One row per family per month, the longest-waiting first.
 */
export async function listMissingBills(today = todayISO()) {
  const tenancies = await listOpenTenancies();
  const latest = await Bill.aggregate([
    { $match: { tenancy: { $in: tenancies.map((t) => t._id) } } },
    { $group: { _id: '$tenancy', month: { $max: '$month' } } },
  ]);
  const lastBilled = new Map(latest.map((row) => [String(row._id), row.month]));

  const rows = [];
  for (const tenancy of tenancies) {
    const months = missingBillMonths({
      startISO: dateToISO(tenancy.startDate),
      dueDay: tenancy.dueDay,
      lastBilledMonth: lastBilled.get(String(tenancy._id)) ?? null,
      today,
    });
    // A family on notice gets no regular bill for the month they leave in (see loadSheet).
    const lastDay = tenancy.lastDate ? dateToISO(tenancy.lastDate) : null;
    const startISO = dateToISO(tenancy.startDate);
    for (const { month, dueDate } of months) {
      if (lastDay && billingPeriod({ startISO, month }).to > lastDay) break;
      rows.push({
        tenancy: tenancy._id,
        house: { _id: tenancy.house._id, name: tenancy.house.name },
        room: { _id: tenancy.room._id, name: tenancy.room.name, floor: tenancy.room.floor },
        tenant: { _id: tenancy.tenant._id, name: tenancy.tenant.name },
        month,
        dueDate,
        daysLate: Math.round((isoToDate(today) - isoToDate(dueDate)) / DAY_MS),
      });
    }
  }

  return rows.sort(
    (a, b) =>
      a.dueDate.localeCompare(b.dueDate) ||
      collator.compare(a.house.name, b.house.name) ||
      a.room.floor - b.room.floor ||
      collator.compare(a.room.name, b.room.name),
  );
}

/**
 * Registered with tenancies (see index.js): a family's start date or starting
 * meter reading can't move once they have bills, because those bills already
 * cover dates and readings counted from the old start.
 */
export async function assertTenancyHasNoBills(tenancyId) {
  const count = await Bill.countDocuments({ tenancy: tenancyId });
  if (count > 0) {
    throw AppError.conflict(
      `This family already has ${count === 1 ? 'a bill' : `${count} bills`}. Delete ${count === 1 ? 'it' : 'them, newest first,'} to change the start date or starting meter reading.`,
    );
  }
}

/**
 * DELETE /bills/:id: removes a bill made by mistake, with its meter reading.
 *
 * Only a family's newest bill can go. Each bill's electricity starts from
 * the previous month's reading, so deleting one in the middle would leave the
 * next bill counting from a reading that no longer exists.
 * Payments register a guard: a bill that money was paid toward stays.
 */
export async function deleteBill(id) {
  const bill = await Bill.findById(id);
  if (!bill) throw AppError.notFound('Bill not found');

  const newest = await Bill.findOne({ tenancy: bill.tenancy }).sort({ month: -1 }).select('month');
  if (newest.month !== bill.month) {
    throw AppError.conflict(`Delete the ${monthLabel(newest.month)} bill first: a family's bills are deleted newest first`);
  }
  for (const guard of billDeleteGuards) await guard(bill);

  await runInTransaction(async (session) => {
    await Bill.deleteOne({ _id: bill._id }, { session });
    await MeterReading.deleteOne({ tenancy: bill.tenancy, month: bill.month }, { session });
    // The main meter reading goes with the last main-meter bill of its month,
    // so it can be typed again (e.g. to fix a mistake).
    const rest = await Bill.find({ house: bill.house, month: bill.month })
      .populate({ path: 'room', select: 'ownMeter' })
      .session(session);
    if (!rest.some((b) => !b.room?.ownMeter)) {
      await MainMeterReading.deleteOne({ house: bill.house, month: bill.month }, { session });
    }
  });
  return { _id: bill._id, house: bill.house, month: bill.month };
}

// Checks other modules add before a bill is deleted (payments: nothing paid
// toward it yet), so billing doesn't need to know about them.
const billDeleteGuards = [];

let recordPaidBills = null;
/**
 * Registered by payments (billing can't import payments: payments imports
 * billing). `recorder(list, user, session)` saves one payment per item.
 */
export function registerPaidBillRecorder(recorder) {
  recordPaidBills = recorder;
}

/** `guard(bill)` throws if the bill must stay. */
export function registerBillDeleteGuard(guard) {
  billDeleteGuards.push(guard);
}

/**
 * Used by move-out: where a family's billing stands. Their latest billed
 * month (null if none yet) and the meter reading the next bill starts from.
 */
export async function getBillingPosition(tenancy) {
  const last = await Bill.findOne({ tenancy: tenancy._id }).sort({ month: -1 }).select('month');
  const lastBilledMonth = last?.month ?? null;
  const nextMonth = lastBilledMonth ? addMonths(lastBilledMonth, 1) : firstBillableMonth({ startISO: dateToISO(tenancy.startDate) });
  return { lastBilledMonth, nextMonth, previousReading: await previousReading(tenancy, nextMonth) };
}

/**
 * Used by move-out, inside its transaction: saves the final bills (and the
 * final meter reading with the last one). Each bill is
 * { month, lines, total, endsOn: "YYYY-MM-DD" | null }; all are due on `dueDate`.
 */
export async function saveFinalBills({ tenancy, bills, finalReading, dueDate, user, session }) {
  if (bills.length === 0) return;
  const lastMonth = bills.at(-1).month;
  if (finalReading !== null && finalReading !== undefined) {
    await MeterReading.create(
      [{ room: tenancy.room._id, tenancy: tenancy._id, month: lastMonth, reading: finalReading, enteredBy: user.id }],
      { session },
    );
  }
  const firstNumber = await reserveNumbers('bill', bills.length, session);
  await Bill.insertMany(
    bills.map((b, i) => ({
      number: firstNumber + i,
      tenancy: tenancy._id,
      room: tenancy.room._id,
      house: tenancy.house._id,
      month: b.month,
      lines: b.lines,
      total: b.total,
      dueDate: isoToDate(dueDate),
      isFinal: true,
      endsOn: b.endsOn ? isoToDate(b.endsOn) : null,
      createdBy: user.id,
    })),
    { session },
  );
}

/** Month-end report: the tenancies with a bill due in `month` (by due date), moved out or not. */
export function tenanciesWithBillsDueIn(month) {
  return Bill.distinct('tenancy', {
    dueDate: { $gte: isoToDate(`${month}-01`), $lt: isoToDate(`${addMonths(month, 1)}-01`) },
  });
}

/** Every bill of these tenancies, oldest month first. Used by payments (the ledger). */
export function listBillsOfTenancies(tenancyIds) {
  return Bill.find({ tenancy: { $in: tenancyIds } })
    .select('tenancy month number total dueDate createdAt')
    .sort({ month: 1 })
    .lean();
}

/**
 * Dashboard: bills due in each month from `fromMonth` to `toMonth` (by due
 * date: the month the money should come in), e.g. [{ month: '2026-12', total, count }].
 */
export async function sumBillsDueByMonth(fromMonth, toMonth) {
  const rows = await Bill.aggregate([
    { $match: { dueDate: { $gte: isoToDate(`${fromMonth}-01`), $lt: isoToDate(`${addMonths(toMonth, 1)}-01`) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$dueDate' } }, total: { $sum: '$total' }, count: { $sum: 1 } } },
  ]);
  return rows.map((row) => ({ month: row._id, total: row.total, count: row.count }));
}
