import mongoose from 'mongoose';
import { PAYMENT_MODES } from '../tenancies/index.js';

/**
 * Money a family paid. Not linked to one bill: the ledger works out which
 * dues it covered (see ledger.calc.js). Nothing here stores a balance.
 */
const paymentSchema = new mongoose.Schema(
  {
    tenancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenancy', required: true },
    // Copied from the tenancy, so "payments in a house" is one simple query.
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: { validator: Number.isInteger, message: '{PATH} must be a whole number of paise' },
    },
    // The calendar day it was paid, stored as midnight UTC (see shared/utils/date.js).
    paidOn: { type: Date, required: true },
    mode: { type: String, enum: PAYMENT_MODES, required: true },
    // e.g. a UPI reference, or "paid by his son".
    note: { type: String, trim: true, default: '' },
    receivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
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

paymentSchema.index({ tenancy: 1, paidOn: 1 });
paymentSchema.index({ paidOn: 1 });

export const Payment = mongoose.model('Payment', paymentSchema);
