import mongoose from 'mongoose';

// rent, electricity, and 'other' for an extra charge such as cleaning or a repair.
export const LINE_TYPES = ['rent', 'electricity', 'other'];

const wholePaise = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of paise',
};

const lineSchema = new mongoose.Schema(
  {
    type: { type: String, enum: LINE_TYPES, required: true },
    // Says how the amount was worked out, e.g. "Electricity: 4521 → 4650 = 129 units × ₹8.50",
    // so a bill still explains itself if the rate or rent changes later.
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0, validate: wholePaise },
  },
  { _id: false },
);

/**
 * One month's charges for one tenancy.
 *
 * A bill never includes unpaid amounts from earlier months. What a family owes
 * overall comes from the ledger formula (Step 5):
 *   openingBalance + sum(bills.total) − sum(payments.amount)
 */
const billSchema = new mongoose.Schema(
  {
    // Bill No. 1, 2, 3… across all houses, printed on the bill. Bills made before
    // numbering was added have none, hence not required (and a sparse index).
    number: { type: Number, min: 1 },
    tenancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenancy', required: true },
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    // Copied from the tenancy, so "bills of a house for a month" is one simple query.
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    lines: {
      type: [lineSchema],
      validate: { validator: (lines) => lines.length > 0, message: 'A bill needs at least one line' },
    },
    total: { type: Number, required: true, min: 0, validate: wholePaise },
    dueDate: { type: Date, required: true },
    // Made at move-out. endsOn is set when the family left before the rent
    // month was over (that month's rent is then pro-rated by days).
    isFinal: { type: Boolean, default: false },
    endsOn: { type: Date, default: null },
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

// The total must always match its lines.
billSchema.pre('validate', function checkTotal() {
  const sum = this.lines.reduce((s, line) => s + line.amount, 0);
  if (sum !== this.total) this.invalidate('total', `Bill total ${this.total} does not match its lines (${sum})`);
});

// A tenancy can have only one bill per month: pressing "Generate" twice, or
// two people generating at once, can never bill a family twice.
billSchema.index({ tenancy: 1, month: 1 }, { unique: true });
billSchema.index({ house: 1, month: 1 });
billSchema.index({ number: 1 }, { unique: true, sparse: true });

export const Bill = mongoose.model('Bill', billSchema);
