import mongoose from 'mongoose';

/**
 * A person who uses the app or received money. There is no per-user password:
 * the people listed in APP_USERS log in with their name + the shared APP_PASSWORD. Users exist so that money records
 * can say who did what (receivedBy / enteredBy / createdBy).
 */
const userSchema = new mongoose.Schema(
  {
    // Shown in the UI exactly as first typed, e.g. "Mayur Patil".
    name: { type: String, required: true, trim: true },
    // Lowercased, single-spaced version used for matching, so "mayur  patil"
    // and "Mayur Patil" are the same person. Unique so two logins at the same
    // moment can't create the same person twice.
    nameKey: { type: String, required: true, unique: true },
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

export const User = mongoose.model('User', userSchema);
