import mongoose from 'mongoose';

export const ELECTRICITY_TYPES = ['submeter', 'shared', 'none'];

/**
 * - rowHouse: several rooms on floors, one family per room
 * - flat:     a single unit rented as a whole; it has exactly one "room"
 *             (created together with the house) so billing and move-in work
 *             the same way for both.
 */
export const PROPERTY_TYPES = ['rowHouse', 'flat'];

const wholePaise = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of paise',
};

/**
 * A house the family owns. Its electricity type decides how bills are made
 * (Step 4):
 * - submeter: each room has its own meter; units × ratePerUnit
 * - shared:   the main meter's units × ratePerUnit, split between the rooms
 *             on it; a room with its own meter pays its units × its own rate
 * - none:     electricity is not billed
 */
const houseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // Lowercased name used for the unique index, so "Green House" and
    // "green  house" can't both exist.
    nameKey: { type: String, required: true, unique: true },
    address: { type: String, trim: true, default: '' },
    // Set when the house is created and not editable afterwards. Houses saved
    // before this field existed read as rowHouse.
    type: { type: String, enum: PROPERTY_TYPES, default: 'rowHouse' },
    electricityType: { type: String, enum: ELECTRICITY_TYPES, default: 'submeter' },
    // Price of one unit (kWh) in paise, e.g. ₹9.50 -> 950. Submeter: every
    // room's rate. Shared: the main meter's rate.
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
