import { AppError } from '../../shared/errors/AppError.js';
import { meterRate, roomHasMeter } from '../houses/index.js';
import { runInTransaction } from '../../shared/db/transaction.js';
import { dateToISO, isoToDate, monthLabel } from '../../shared/utils/date.js';
import { formatRupees } from '../../shared/utils/money.js';
import {
  billingPeriod,
  billTotal,
  getBillingPosition,
  periodLabel,
  saveFinalBills,
  submeterLine,
} from '../billing/index.js';
import { getAccountBalance } from '../payments/index.js';
import { closeTenancy, getTenancy } from '../tenancies/index.js';
import { finalRentMonths, settle } from './settlement.calc.js';

/**
 * Works out the whole settlement without saving anything. Preview and
 * move-out both call this, so what was previewed is exactly what is saved.
 */
async function buildSettlement(tenancyId, input) {
  const tenancy = await getTenancy(tenancyId);
  if (tenancy.status === 'closed') throw AppError.conflict('This family has already moved out');

  const startISO = dateToISO(tenancy.startDate);
  const { moveOutDate } = input;
  if (moveOutDate < startISO) {
    throw AppError.badRequest(`The move-out date can't be before ${tenancy.isExisting ? 'the app start date' : 'the move-in date'} (${startISO})`);
  }

  // 1. Rent not billed yet, up to the day they left.
  const { lastBilledMonth, nextMonth, previousReading } = await getBillingPosition(tenancy);
  const months = finalRentMonths({ startISO, rent: tenancy.rent, nextMonth, moveOutDate });
  if (months.length === 0) {
    const billedTo = billingPeriod({ startISO, month: lastBilledMonth }).to;
    throw AppError.badRequest(
      `They are already billed up to ${billedTo} (the ${monthLabel(lastBilledMonth)} bill). Choose a later move-out date, or delete that bill first.`,
    );
  }

  // 2. Electricity since the last bill, on the last final bill.
  const house = tenancy.house;
  const hasMeter = roomHasMeter(house, tenancy.room);
  let electricity = null;
  let finalMeterReading = null;
  if (hasMeter) {
    if (input.finalMeterReading === null) throw AppError.badRequest('Enter the final meter reading');
    if (previousReading !== null && input.finalMeterReading < previousReading) {
      throw AppError.badRequest(`The final reading ${input.finalMeterReading} is less than the last reading ${previousReading}`);
    }
    finalMeterReading = input.finalMeterReading;
    electricity = submeterLine({ previous: previousReading, current: finalMeterReading, ratePerUnit: meterRate(house, tenancy.room) });
  } else if (house.electricityType === 'shared' && input.electricityAmount > 0) {
    // A main-meter room: their share of the last main bill, typed in.
    electricity = { type: 'electricity', label: 'Electricity: share of the last bill', amount: input.electricityAmount };
  }

  const bills = months.map(({ month, period, endsOn, line }, i) => {
    const lines = [line, ...(i === months.length - 1 && electricity ? [electricity] : [])];
    return { month, endsOn, period: periodLabel({ from: period.from, to: endsOn ?? period.to }), lines, total: billTotal(lines) };
  });
  const finalCharges = bills.reduce((sum, b) => sum + b.total, 0);

  // 3. The settlement.
  const balanceBefore = await getAccountBalance(tenancy);
  const deposit = tenancy.deposit?.amount ?? 0;
  const amounts = settle({ deposit, balanceBefore, finalCharges, deductions: input.deductions });

  return {
    tenancy,
    finalMeterReading,
    preview: {
      tenancy: tenancy._id,
      moveOutDate,
      previousReading: hasMeter ? previousReading : null,
      deposit,
      balanceBefore,
      bills,
      finalCharges,
      deductions: input.deductions,
      ...amounts,
    },
  };
}

/** POST /tenancies/:id/settlement-preview */
export async function previewSettlement(tenancyId, input) {
  return (await buildSettlement(tenancyId, input)).preview;
}

/**
 * POST /tenancies/:id/move-out: the final bills, the settlement on the
 * tenancy, tenancy closed and room emptied, all in ONE transaction. If any
 * part fails, nothing changes: no final bill without a closed tenancy, and no
 * empty room while the family is still on the books.
 */
export async function moveOut(tenancyId, input, user) {
  const { tenancy, finalMeterReading, preview } = await buildSettlement(tenancyId, input);

  if (preview.refund < 0) {
    throw AppError.conflict(
      `The deposit doesn't cover what they owe. Collect ${formatRupees(preview.stillOwes)} first (record it as a payment), then move them out.`,
    );
  }
  if (preview.refund !== input.expectedRefund) {
    throw AppError.conflict('The amounts changed since you checked (a bill or payment was added). Check the settlement again.');
  }
  if (preview.refund > 0 && (!input.refundMode || !input.refundedOn)) {
    throw AppError.badRequest('Enter how and when the refund was paid');
  }
  if (preview.refund > 0 && input.refundedOn < preview.moveOutDate) {
    throw AppError.badRequest("The refund date can't be before the move-out date");
  }

  await runInTransaction(async (session) => {
    await saveFinalBills({
      tenancy,
      bills: preview.bills,
      finalReading: finalMeterReading,
      dueDate: preview.moveOutDate, // settled from the deposit on the day they leave
      user,
      session,
    });
    await closeTenancy(
      tenancy,
      {
        moveOutDate: isoToDate(preview.moveOutDate),
        finalMeterReading,
        deposit: preview.deposit,
        balanceBefore: preview.balanceBefore,
        finalCharges: preview.finalCharges,
        deductions: preview.deductions,
        refundAmount: preview.refund,
        refundMode: preview.refund > 0 ? input.refundMode : null,
        refundedOn: preview.refund > 0 ? isoToDate(input.refundedOn) : null,
        settledBy: user.id,
        settledAt: new Date(),
      },
      session,
    );
  });

  return getTenancy(tenancyId);
}

/**
 * Registered with billing (see index.js): bills of a family that has moved
 * out can't be deleted; they are part of the settlement.
 */
export async function assertTenancyNotSettled(bill) {
  const tenancy = await getTenancy(bill.tenancy);
  if (tenancy.status === 'closed') {
    throw AppError.conflict("This family has moved out and their account is settled, so their bills can't be deleted");
  }
}
