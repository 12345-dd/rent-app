import mongoose from 'mongoose';

export const ROOM_STATUSES = ['vacant', 'occupied', 'notice'];

// 0 = ground floor, 1 = 1st, 2 = 2nd, 3 = 3rd (the houses go up to 3 floors).
export const MIN_FLOOR = 0;
export const MAX_FLOOR = 3;

const wholePaise = {
  validator: Number.isInteger,
  message: '{PATH} must be a whole number of paise',
};

/**
 * A room inside a house; one family lives in one room.
 *
 * `status` and `currentTenancy` are NOT edited through the rooms API. They
 * change only as part of the tenancy flows (move-in in Step 3, notice and
 * move-out in Step 7), so a room can never say "occupied" without a tenancy
 * behind it, or the other way round.
 */
const roomSchema = new mongoose.Schema(
  {
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    name: { type: String, required: true, trim: true },
    nameKey: { type: String, required: true },
    // Rooms created before floors existed read as 0 (ground) thanks to the default.
    floor: {
      type: Number,
      min: MIN_FLOOR,
      max: MAX_FLOOR,
      default: 0,
      validate: { validator: Number.isInteger, message: 'floor must be a whole number' },
    },
    // Defaults offered on the move-in form; each tenancy stores its own actual rent.
    defaultRent: { type: Number, required: true, min: 0, validate: wholePaise },
    defaultDeposit: { type: Number, min: 0, default: 0, validate: wholePaise },
    meterNumber: { type: String, trim: true, default: '' },
    // Houses with one shared meter only: this room has its own separate meter
    // (often the ground floor). It is read like a submeter: (reading now − last
    // reading) × the room's own ratePerUnit below, and the room is left out when
    // the main meter's bill is split.
    ownMeter: { type: Boolean, default: false },
    // Price of one unit in paise for an own-meter room (0 for every other room).
    ratePerUnit: { type: Number, min: 0, default: 0, validate: wholePaise },
    status: { type: String, enum: ROOM_STATUSES, default: 'vacant' },
    currentTenancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenancy', default: null },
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

// Room names are unique inside a house ("Room 1" can exist in every house).
// This index also makes "all rooms of a house" queries fast.
roomSchema.index({ house: 1, nameKey: 1 }, { unique: true });

export const Room = mongoose.model('Room', roomSchema);
