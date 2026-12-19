import mongoose from 'mongoose';

/**
 * A submeter reading taken for a month's bill. The next month's bill starts
 * from this reading. (The very first starting point is the tenancy's
 * startMeterReading, taken at move-in.)
 */
const meterReadingSchema = new mongoose.Schema(
  {
    room: { type: mongoose.Schema.Types.ObjectId, ref: 'Room', required: true },
    tenancy: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenancy', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    reading: { type: Number, required: true, min: 0, validate: Number.isInteger },
    enteredBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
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

// One reading per tenancy per month; also makes "latest reading before a month" fast.
meterReadingSchema.index({ tenancy: 1, month: 1 }, { unique: true });

export const MeterReading = mongoose.model('MeterReading', meterReadingSchema);
