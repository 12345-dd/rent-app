import mongoose from 'mongoose';

/**
 * Running numbers, e.g. { _id: 'bill', seq: 42 }: the last bill number given out.
 * `$inc` on one document is atomic, so two people generating at once can never
 * get the same number.
 */
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, required: true, default: 0 },
});

export const Counter = mongoose.model('Counter', counterSchema);

/** Reserves `count` numbers in a row and returns the first one. */
export async function reserveNumbers(name, count, session) {
  const counter = await Counter.findOneAndUpdate(
    { _id: name },
    { $inc: { seq: count } },
    { upsert: true, new: true, session },
  );
  return counter.seq - count + 1;
}
