import mongoose from 'mongoose';

/**
 * The main meter's reading in a shared-meter house, taken for a month's
 * bills. The next month's main bill starts from it: (reading now − this
 * reading) × the house's rate per unit. For the very first main bill the last
 * reading is typed on the billing screen.
 */
const mainMeterReadingSchema = new mongoose.Schema(
  {
    house: { type: mongoose.Schema.Types.ObjectId, ref: 'House', required: true },
    month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
    reading: { type: Number, required: true, min: 0, validate: Number.isInteger },
    // The reading this month's main bill started from, so bills made later in
    // the same month use exactly the same units.
    previous: { type: Number, required: true, min: 0, validate: Number.isInteger },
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

// One main reading per house per month; also makes "latest reading before a month" fast.
mainMeterReadingSchema.index({ house: 1, month: 1 }, { unique: true });

export const MainMeterReading = mongoose.model('MainMeterReading', mainMeterReadingSchema);
