import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addDaysISO, addMonths, currentMonth, daysInMonth, isValidISODate, monthLabel, todayISO } from './date.js';

describe('todayISO', () => {
  it('is the date in India, not in UTC', () => {
    // 8 pm UTC on 18 Dec is already 1:30 am on 19 Dec in India.
    assert.equal(todayISO(new Date('2026-12-18T20:00:00Z')), '2026-12-19');
    assert.equal(todayISO(new Date('2026-12-18T18:29:00Z')), '2026-12-18');
    assert.equal(currentMonth(new Date('2026-12-31T19:00:00Z')), '2027-01');
  });
});

describe('addDaysISO', () => {
  it('crosses months and years', () => {
    assert.equal(addDaysISO('2026-12-18', 30), '2027-01-17');
    assert.equal(addDaysISO('2027-03-01', -1), '2027-02-28');
  });
});

describe('addMonths', () => {
  it('crosses years in both directions', () => {
    assert.equal(addMonths('2026-12', 1), '2027-01');
    assert.equal(addMonths('2026-01', -1), '2025-12');
    assert.equal(addMonths('2026-07', -5), '2026-02');
  });
});

describe('daysInMonth', () => {
  it('knows leap years', () => {
    assert.equal(daysInMonth('2027-02'), 28);
    assert.equal(daysInMonth('2028-02'), 29);
    assert.equal(daysInMonth('2026-12'), 31);
  });
});

describe('isValidISODate', () => {
  it('accepts only real calendar days', () => {
    assert.equal(isValidISODate('2026-12-18'), true);
    assert.equal(isValidISODate('2026-02-30'), false);
    assert.equal(isValidISODate('18-12-2026'), false);
    assert.equal(isValidISODate(''), false);
  });
});

describe('monthLabel', () => {
  it('names the month', () => {
    assert.equal(monthLabel('2026-12'), 'December 2026');
  });
});
