import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { finalRentMonths, settle } from './settlement.calc.js';

// Money is in paise: ₹3,500 = 350000.
// The family: moved in 6 Oct, rent ₹3,500, so rent months run 6th – 5th.
const family = { startISO: '2026-10-06', rent: 350000 };

describe('finalRentMonths', () => {
  it('bills every unbilled whole month, and pro-rates the month they leave in', () => {
    // Last bill: October. Left on 15 Dec.
    const months = finalRentMonths({ ...family, nextMonth: '2026-11', moveOutDate: '2026-12-15' });
    assert.deepEqual(
      months.map((m) => [m.month, m.endsOn, m.line.amount]),
      [
        ['2026-11', null, 350000], // 6 Nov – 5 Dec, full
        ['2026-12', '2026-12-15', 112903], // 6 – 15 Dec: 10 of 31 days
      ],
    );
    assert.equal(months[1].line.label, 'Rent for 6 Dec – 15 Dec 2026 (10 of 31 days)');
  });

  it('charges a full month when they leave on its last day', () => {
    const months = finalRentMonths({ ...family, nextMonth: '2026-11', moveOutDate: '2026-12-05' });
    assert.deepEqual(months.map((m) => [m.month, m.endsOn, m.line.amount]), [['2026-11', null, 350000]]);
  });

  it('charges one day when they leave on the first day of a rent month', () => {
    const months = finalRentMonths({ ...family, nextMonth: '2026-11', moveOutDate: '2026-11-06' });
    assert.equal(months.length, 1);
    assert.equal(months[0].line.amount, Math.round(350000 / 30)); // 6 Nov – 5 Dec is 30 days
  });

  it('has nothing to bill when they leave inside a month that is already billed', () => {
    // Next unbilled month starts 6 Nov; leaving on 1 Nov is inside October's bill.
    assert.deepEqual(finalRentMonths({ ...family, nextMonth: '2026-11', moveOutDate: '2026-11-01' }), []);
  });
});

describe('settle: refund = deposit − balance − final charges − deductions', () => {
  it('refunds what is left of the deposit', () => {
    const result = settle({
      deposit: 700000,
      balanceBefore: 0,
      finalCharges: 564903,
      deductions: [{ reason: 'Broken tap', amount: 50000 }],
    });
    assert.deepEqual(result, { totalDeductions: 50000, owed: 564903, refund: 85097, stillOwes: 0 });
  });

  it('shows a shortfall when the deposit does not cover everything', () => {
    const result = settle({ deposit: 100000, balanceBefore: 200000, finalCharges: 494113, deductions: [] });
    assert.equal(result.refund, -594113);
    assert.equal(result.stillOwes, 594113);
  });

  it('gives back money paid in advance', () => {
    const result = settle({ deposit: 500000, balanceBefore: -100000, finalCharges: 300000, deductions: [] });
    assert.equal(result.refund, 300000);
  });

  it('adds up several deductions', () => {
    const result = settle({
      deposit: 500000,
      balanceBefore: 0,
      finalCharges: 0,
      deductions: [
        { reason: 'Painting', amount: 100000 },
        { reason: 'Cleaning', amount: 25050 },
      ],
    });
    assert.equal(result.totalDeductions, 125050);
    assert.equal(result.refund, 374950);
  });

  it('is exactly zero when the deposit covers everything to the paisa', () => {
    const result = settle({ deposit: 350000, balanceBefore: 100000, finalCharges: 250000, deductions: [] });
    assert.equal(result.refund, 0);
    assert.equal(result.stillOwes, 0);
  });
});
