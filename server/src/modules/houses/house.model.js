import mongoose from 'mongoose';

export const ELECTRICITY_TYPES = ['submeter', 'shared', 'none'];

const wholePaise = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of paise',
};

/**
 * A house the family owns. Its electricity type decides how bills are made
 * (Step 4):
 * - submeter: each room has its own meter; units × ratePerUnit
 * - shared:   one main bill, split between rooms
 * - none:     electricity is not billed
 */
const houseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Lowercased name used for the unique index, so "Green House" and
    // "green  house" can't both exist.
    nameKey: { type: String, required: true, unique: true },
    address: { type: String, trim: true, default: '' },
    electricityType: { type: String, enum: ELECTRICITY_TYPES, default: 'submeter' },
    // Price of one unit (kWh) in paise, e.g. ₹9.50 -> 950. Only used for `submeter`.
    ratePerUnit: { type: Number, min: 0, default: 0, validate: wholePaise },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.nameKey;
        delete ret.__v;
        return ret;
      },
    },
  },
);

export const House = mongoose.model('House', houseSchema);
