import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addMonths } from '../../shared/utils/date.js';
import {
  billingPeriod,
  billTotal,
  dueDateISO,
  firstBillableMonth,
  missingBillMonths,
  nextBill,
  partialRentLine,
  periodLabel,
  rentLine,
  mainMeterBill,
  sharedLines,
  splitAmount,
  submeterLine,
  startOneMonthEarlier,
} from './billing.calc.js';

// Money is in paise everywhere: ₹3,500 = 350000.

describe('firstBillableMonth', () => {
  it('is the month of the start date', () => {
    assert.equal(firstBillableMonth({ startISO: '2026-11-06' }), '2026-11');
  });
});

describe('billingPeriod', () => {
  it('runs from the move-in day to the day before it next month', () => {
    assert.deepEqual(billingPeriod({ startISO: '2026-11-06', month: '2026-11' }), {
      from: '2026-11-06',
      to: '2026-12-05',
      next: '2026-12-06',
    });
  });

  it('is a plain calendar month for a family that started on the 1st', () => {
    assert.deepEqual(billingPeriod({ startISO: '2026-12-01', month: '2027-02' }), {
      from: '2027-02-01',
      to: '2027-02-28',
      next: '2027-03-01',
    });
  });

  it('uses the last day of a shorter month (started on the 31st)', () => {
    assert.deepEqual(billingPeriod({ startISO: '2027-01-31', month: '2027-01' }), {
      from: '2027-01-31',
      to: '2027-02-27',
      next: '2027-02-28',
    });
  });

  it('leaves no gap and no overlap between one rent month and the next', () => {
    for (const startISO of ['2026-01-01', '2026-11-06', '2026-01-29', '2026-01-31']) {
      let month = startISO.slice(0, 7);
      for (let i = 0; i < 24; i += 1) {
        const next = addMonths(month, 1);
        assert.equal(
          billingPeriod({ startISO, month }).next,
          billingPeriod({ startISO, month: next }).from,
          `start ${startISO}, ${month} -> ${next}`,
        );
        month = next;
      }
    }
  });
});

describe('periodLabel', () => {
  it('names a whole calendar month', () => {
    assert.equal(periodLabel({ from: '2026-12-01', to: '2026-12-31' }), 'December 2026');
  });

  it('shows both days otherwise', () => {
    assert.equal(periodLabel({ from: '2026-11-06', to: '2026-12-05' }), '6 Nov – 5 Dec 2026');
  });
});

describe('rentLine', () => {
  it('always charges the full monthly rent', () => {
    const period = billingPeriod({ startISO: '2026-11-25', month: '2026-11' });
    assert.deepEqual(rentLine({ rent: 350000, period }), {
      type: 'rent',
      label: 'Rent for 25 Nov – 24 Dec 2026',
      amount: 350000,
    });
  });
});

describe('partialRentLine (the month a family leaves in)', () => {
  const period = billingPeriod({ startISO: '2026-10-06', month: '2026-12' }); // 6 Dec – 5 Jan, 31 days

  it('charges rent × days stayed ÷ days in the rent month, rounded to the paisa', () => {
    const line = partialRentLine({ rent: 350000, period, lastDay: '2026-12-15' });
    assert.equal(line.amount, 112903); // 350000 × 10 / 31 = 112903.2
    assert.equal(line.label, 'Rent for 6 Dec – 15 Dec 2026 (10 of 31 days)');
  });

  it('counts the first day as one day', () => {
    assert.equal(partialRentLine({ rent: 310000, period, lastDay: '2026-12-06' }).amount, 10000);
  });

  it('is the full rent when they stay to the last day', () => {
    assert.deepEqual(partialRentLine({ rent: 350000, period, lastDay: '2027-01-05' }), rentLine({ rent: 350000, period }));
  });
});

describe('submeterLine', () => {
  it('charges units used × price of a unit', () => {
    assert.deepEqual(submeterLine({ previous: 4521, current: 4650, ratePerUnit: 850 }), {
      type: 'electricity',
      label: 'Electricity: 4521 → 4650 = 129 units × ₹8.50',
      amount: 109650,
    });
  });

  it('charges nothing when there is no earlier reading', () => {
    assert.equal(submeterLine({ previous: null, current: 1000, ratePerUnit: 850 }).amount, 0);
  });

  it('charges nothing when no units were used', () => {
    assert.equal(submeterLine({ previous: 1000, current: 1000, ratePerUnit: 850 }).amount, 0);
  });

  it('refuses a reading lower than the previous one', () => {
    assert.throws(() => submeterLine({ previous: 1000, current: 999, ratePerUnit: 850 }), RangeError);
  });
});

describe('splitAmount', () => {
  it('gives leftover paise to the parts that lost most in rounding', () => {
    assert.deepEqual(splitAmount(1000, [1, 1, 1]), [334, 333, 333]);
    assert.deepEqual(splitAmount(1000, [4, 1]), [800, 200]);
  });

  it('never loses or creates a paisa', () => {
    for (const [total, weights] of [
      [100001, [3, 3, 3]],
      [99999, [1, 2, 3, 4]],
      [1, [1, 1, 1]],
      [123457, [5, 1, 1, 2, 7]],
    ]) {
      const parts = splitAmount(total, weights);
      assert.equal(parts.reduce((a, b) => a + b, 0), total);
      assert.ok(parts.every(Number.isInteger));
    }
  });

  it('returns zeros when nothing can be split', () => {
    assert.deepEqual(splitAmount(1000, [0, 0]), [0, 0]);
    assert.deepEqual(splitAmount(1000, []), []);
  });
});

describe('sharedLines', () => {
  it('splits equally per room', () => {
    const lines = sharedLines({ total: 300000, splitBy: 'room', people: [4, 1, 1] });
    assert.deepEqual(lines.map((l) => l.amount), [100000, 100000, 100000]);
    assert.equal(lines[0].label, 'Electricity: equal share (1 of 3 rooms) of ₹3,000');
  });

  it('splits by the number of people in each room', () => {
    const lines = sharedLines({ total: 300000, splitBy: 'people', people: [4, 1, 1] });
    assert.deepEqual(lines.map((l) => l.amount), [200000, 50000, 50000]);
    assert.equal(lines[0].label, "Electricity: 4 of 6 people's share of ₹3,000");
  });
});

describe('mainMeterBill', () => {
  it('is units used on the main meter × the house rate', () => {
    assert.deepEqual(mainMeterBill({ previous: 8000, current: 8300, ratePerUnit: 800 }), {
      previous: 8000,
      current: 8300,
      units: 300,
      ratePerUnit: 800,
      total: 240000,
      label: 'main meter 8000 → 8300 = 300 units × ₹8',
    });
  });

  it('refuses a reading lower than the last one', () => {
    assert.throws(() => mainMeterBill({ previous: 8000, current: 7999, ratePerUnit: 800 }), RangeError);
  });

  it('says where the total came from on each share', () => {
    const [line] = sharedLines({ total: 240000, splitBy: 'room', people: [1, 1], source: 'main meter 8000 → 8300 = 300 units × ₹8' });
    assert.equal(line.label, 'Electricity: equal share (1 of 2 rooms) of ₹2,400 (main meter 8000 → 8300 = 300 units × ₹8)');
    assert.equal(line.amount, 120000);
  });
});

describe('billTotal', () => {
  it('adds the line amounts', () => {
    assert.equal(billTotal([{ amount: 350000 }, { amount: 109650 }, { amount: 5000 }]), 464650);
    assert.equal(billTotal([]), 0);
  });
});

describe('dueDateISO (rent is paid after the rent month)', () => {
  it('is the due day of the next calendar month', () => {
    assert.equal(dueDateISO('2026-11', 6, '2026-11-06'), '2026-12-06');
    assert.equal(dueDateISO('2026-12', 5, '2026-12-01'), '2027-01-05');
  });

  it('is never before the rent month is complete', () => {
    // Joined 25 Nov with due day 5: the November month ends 24 Dec, so due 25 Dec, not 5 Dec.
    assert.equal(dueDateISO('2026-11', 5, '2026-11-25'), '2026-12-25');
  });
});

describe('missingBillMonths', () => {
  const family = { startISO: '2026-11-06', dueDay: 6 };

  it('lists a month whose bill is past its due date and not made', () => {
    assert.deepEqual(missingBillMonths({ ...family, lastBilledMonth: null, today: '2026-12-19' }), [
      { month: '2026-11', dueDate: '2026-12-06' },
    ]);
  });

  it('does not count a bill due today as late', () => {
    assert.deepEqual(missingBillMonths({ ...family, lastBilledMonth: null, today: '2026-12-06' }), []);
  });

  it('starts after the last bill', () => {
    assert.deepEqual(missingBillMonths({ ...family, lastBilledMonth: '2026-11', today: '2026-12-19' }), []);
    assert.deepEqual(
      missingBillMonths({ ...family, lastBilledMonth: '2026-11', today: '2027-02-10' }).map((m) => m.month),
      ['2026-12', '2027-01'],
    );
  });
});

describe('nextBill', () => {
  it('is the month after the last bill, with its period and dates', () => {
    assert.deepEqual(nextBill({ startISO: '2026-11-06', dueDay: 6, lastBilledMonth: '2026-11' }), {
      month: '2026-12',
      from: '2026-12-06',
      to: '2027-01-05',
      canMakeFrom: '2027-01-06',
      dueDate: '2027-01-06',
    });
  });

  it('is the first month when nothing is billed yet', () => {
    assert.equal(nextBill({ startISO: '2026-11-06', dueDay: 6, lastBilledMonth: null }).month, '2026-11');
  });
});

describe('startOneMonthEarlier', () => {
  it('moves the app start back one month on the same day', () => {
    assert.equal(startOneMonthEarlier('2026-12-18'), '2026-11-18');
    assert.equal(startOneMonthEarlier('2027-01-05'), '2026-12-05');
  });
  it('uses the last day when the earlier month is shorter', () => {
    assert.equal(startOneMonthEarlier('2026-03-31'), '2026-02-28');
  });
});
