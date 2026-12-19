import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { allocatePayments, buildStatement, ledgerBalance, paymentsPerBill, unpaidBills } from './ledger.calc.js';

// Money is in paise: ₹3,500 = 350000.
const bill = (month, total, extra = {}) => ({ _id: month, month, total, ...extra });
const payment = (amount, paidOn = '2026-12-10') => ({ _id: `${amount}-${paidOn}`, amount, paidOn });

describe('ledgerBalance: openingBalance + bills − payments', () => {
  it('is what they owe', () => {
    const balance = ledgerBalance({
      openingBalance: 200000,
      bills: [bill('2026-11', 435000), bill('2026-12', 420000)],
      payments: [payment(300000), payment(100000)],
    });
    assert.equal(balance, 200000 + 435000 + 420000 - 300000 - 100000);
  });

  it('is negative when they paid ahead', () => {
    assert.equal(ledgerBalance({ openingBalance: -50000, bills: [bill('2026-11', 350000)], payments: [payment(350000)] }), -50000);
  });

  it('is the opening balance with no bills or payments', () => {
    assert.equal(ledgerBalance({ openingBalance: 0, bills: [], payments: [] }), 0);
  });
});

describe('allocatePayments', () => {
  it('pays old dues first, then the oldest bill', () => {
    const result = allocatePayments({
      openingBalance: 200000,
      bills: [bill('2026-11', 435000)],
      payments: [payment(300000)],
    });
    assert.deepEqual(result.opening, { owed: 200000, paid: 200000, due: 0 });
    assert.equal(result.bills[0].paid, 100000);
    assert.equal(result.bills[0].due, 335000);
    assert.equal(result.advance, 0);
  });

  it('pays bills oldest month first, whatever order they come in', () => {
    const result = allocatePayments({
      openingBalance: 0,
      bills: [bill('2026-12', 300000), bill('2026-11', 300000)],
      payments: [payment(400000)],
    });
    assert.deepEqual(
      result.bills.map((b) => [b.month, b.paid, b.due]),
      [
        ['2026-11', 300000, 0],
        ['2026-12', 100000, 200000],
      ],
    );
  });

  it('keeps extra money as an advance', () => {
    const result = allocatePayments({ openingBalance: 0, bills: [bill('2026-11', 300000)], payments: [payment(350000)] });
    assert.equal(result.bills[0].due, 0);
    assert.equal(result.advance, 50000);
  });

  it('counts old dues paid ahead (negative opening balance) as money paid', () => {
    const result = allocatePayments({ openingBalance: -100000, bills: [bill('2026-11', 300000)], payments: [] });
    assert.deepEqual(result.opening, { owed: 0, paid: 0, due: 0 });
    assert.equal(result.bills[0].paid, 100000);
    assert.equal(result.bills[0].due, 200000);
  });

  it('always agrees with the ledger balance', () => {
    const cases = [
      { openingBalance: 200000, bills: [bill('2026-11', 435000), bill('2026-12', 420000)], payments: [payment(300000)] },
      { openingBalance: -100000, bills: [bill('2026-11', 300000)], payments: [payment(500000)] },
      { openingBalance: 0, bills: [], payments: [payment(1000)] },
    ];
    for (const input of cases) {
      const { opening, bills, advance } = allocatePayments(input);
      const stillDue = opening.due + bills.reduce((s, b) => s + b.due, 0);
      assert.equal(stillDue - advance, ledgerBalance(input));
    }
  });
});

describe('unpaidBills', () => {
  const allocated = [
    { month: '2026-10', due: 0, dueDate: '2026-11-06' },
    { month: '2026-11', due: 335000, dueDate: '2026-12-11' },
    { month: '2026-12', due: 300000, dueDate: '2027-01-11' },
  ];

  it('lists only bills with money still due, with days late', () => {
    assert.deepEqual(
      unpaidBills(allocated, '2026-12-19').map((b) => [b.month, b.daysLate]),
      [
        ['2026-11', 8],
        ['2026-12', 0], // not due yet
      ],
    );
  });

  it('is not late on the due date itself', () => {
    assert.equal(unpaidBills(allocated, '2026-12-11')[0].daysLate, 0);
  });
});

describe('buildStatement', () => {
  const input = {
    startISO: '2026-11-11',
    openingBalance: 200000,
    bills: [bill('2026-11', 435000, { billDate: '2026-12-11', label: 'November 2026 bill' })],
    payments: [payment(300000, '2026-12-11'), payment(100000, '2026-11-20')],
  };

  it('lists old dues, then bills and payments by date with the balance after each', () => {
    const rows = buildStatement(input);
    assert.deepEqual(
      rows.map((r) => [r.kind, r.date, r.change, r.balance]),
      [
        ['opening', '2026-11-11', 200000, 200000],
        ['payment', '2026-11-20', -100000, 100000],
        ['bill', '2026-12-11', 435000, 535000], // on the same day a bill comes before a payment
        ['payment', '2026-12-11', -300000, 235000],
      ],
    );
  });

  it('ends at the ledger balance', () => {
    assert.equal(buildStatement(input).at(-1).balance, ledgerBalance(input));
  });

  it('has no old-dues line when there were none', () => {
    const rows = buildStatement({ ...input, openingBalance: 0 });
    assert.notEqual(rows[0].kind, 'opening');
  });
});

describe('paymentsPerBill', () => {
  const bills = [
    { _id: 'dec', month: '2026-12', total: 500000 },
    { _id: 'nov', month: '2026-11', total: 470000 },
  ];

  it('pays old dues first, then the oldest bill, splitting a payment across bills', () => {
    const map = paymentsPerBill({
      openingBalance: 300000,
      bills,
      payments: [
        { _id: 'p2', amount: 600000, paidOn: '2026-12-20' },
        { _id: 'p1', amount: 400000, paidOn: '2026-12-15' },
      ],
    });
    // p1 (paid first): ₹3,000 old dues + ₹1,000 of November; p2: ₹3,700 of November, ₹2,300 of December
    assert.deepEqual(map.get('nov'), [
      { payment: 'p1', amount: 100000 },
      { payment: 'p2', amount: 370000 },
    ]);
    assert.deepEqual(map.get('dec'), [{ payment: 'p2', amount: 230000 }]);
  });

  it('uses money paid ahead before the app first, and leaves unpaid bills empty', () => {
    const map = paymentsPerBill({ openingBalance: -100000, bills, payments: [] });
    assert.deepEqual(map.get('nov'), [{ payment: null, amount: 100000 }]);
    assert.deepEqual(map.get('dec'), []);
  });

  it('agrees with allocatePayments on how much of each bill is paid', () => {
    const input = { openingBalance: 50000, bills, payments: [{ _id: 'p', amount: 700000, paidOn: '2026-12-01' }] };
    const map = paymentsPerBill(input);
    for (const bill of allocatePayments(input).bills) {
      const paid = map.get(bill._id).reduce((s, part) => s + part.amount, 0);
      assert.equal(paid, bill.paid);
    }
  });
});
