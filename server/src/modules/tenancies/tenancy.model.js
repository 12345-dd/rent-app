import mongoose from 'mongoose';

export const TENANCY_STATUSES = ['active', 'notice', 'closed'];
export const PAYMENT_MODES = ['cash', 'upi'];

const wholePaise = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of paise',
};

/**
 * One family's stay in one room, from move-in to move-out.
 * Rent and deposit are copied here at move-in, so later changes to the room's
 * default rent don't change what this family agreed to.
 *
 * Note what is NOT stored: the balance. It is always calculated as
 *   openingBalance + sum(bills.total) − sum(payments.amount)
 * so it can never drift out of sync with the bills and payments.
 */
const depositSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 0, validate: wholePaise },
    mode: { type: String, enum: [...PAYMENT_MODES, null], default: null },
    receivedOn: { type: Date, default: null },
    // Who took the money; null for deposits paid before the app was used.
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    receivedBeforeApp: { type: Boolean, default: false },
  },
  { _id: false },
);

/**
 * Written once, at move-out. The numbers are kept as they were on that day,
 * so the settlement still reads the same later:
 *   refund = deposit − balance (after the final bills) − deductions
 */
const settlementSchema = new mongoose.Schema(
  {
    moveOutDate: { type: Date, required: true },
    finalMeterReading: { type: Number, min: 0, default: null },
    deposit: { type: Number, required: true, min: 0, validate: wholePaise },
    // What they owed before the final bills (negative = paid in advance).
    balanceBefore: { type: Number, required: true, validate: wholePaise },
    // Total of the final bills made at move-out (last rent, electricity).
    finalCharges: { type: Number, required: true, min: 0, validate: wholePaise },
    deductions: [
      new mongoose.Schema(
        {
          reason: { type: String, required: true, trim: true },
          amount: { type: Number, required: true, min: 1, validate: wholePaise },
        },
        { _id: false },
      ),
    ],
    refundAmount: { type: Number, required: true, min: 0, validate: wholePaise },
    refundMode: { type: String, enum: [...PAYMENT_MODES, null], default: null },
    refundedOn: { type: Date, default: null },
    settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    settledAt: { type: Date, required: true },
  },
  { _id: false },
);

const tenancySchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true, index: true },
    // Copied from the room, so "all tenancies in a house" (billing) needs no join.
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true, index: true },
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true, index: true },

    // true = was already living here before the app was used.
    isExisting: { type: Boolean, required: true },
    // Existing tenants only, for the record. Never used for billing.
    originalMoveInDate: { type: Date, default: null },
    // New tenant: the move-in day. Existing tenant: the day the app took over.
    startDate: { type: Date, required: true },

    rent: { type: Number, required: true, min: 0, validate: wholePaise },
    dueDay: { type: Number, required: true, min: 1, max: 28 },
    noticePeriodDays: { type: Number, required: true, min: 0, max: 180, default: 30 },
    // Meter reading on startDate; null when the house has no submeters.
    startMeterReading: { type: Number, min: 0, default: null },
    // Dues on startDate: positive = they owe, negative = paid in advance. 0 for new tenants.
    openingBalance: { type: Number, default: 0, validate: wholePaise },
    deposit: { type: depositSchema, required: true },

    status: { type: String, enum: TENANCY_STATUSES, default: 'active', index: true },
    noticeDate: { type: Date, default: null },
    // On notice: the day they plan to leave. Closed: the day they left.
    lastDate: { type: Date, default: null },
    settlement: { type: settlementSchema, default: null },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const Tenancy = mongoose.model('Tenancy', tenancySchema);
