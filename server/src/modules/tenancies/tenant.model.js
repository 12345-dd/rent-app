import mongoose from 'mongoose';

export const ID_PROOF_TYPES = ['aadhaar', 'pan', 'voterId', 'drivingLicence', 'passport', 'other'];

/**
 * A family: who they are, independent of where they live.
 *
 * Tenant is kept separate from Tenancy (a stay in one room), so if a family
 * changes rooms or comes back later, their history stays connected.
 */
const memberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true, min: 0, max: 120 },
    relation: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const idProofSchema = new mongoose.Schema(
  {
    type: { type: String, enum: [...ID_PROOF_TYPES, null], default: null },
    // Only the last 4 characters are ever stored, never the full Aadhaar number.
    last4: { type: String, default: '', match: /^([A-Z0-9]{4})?$/ },
    // The uploaded photo/PDF. `key` points into private storage; it is never
    // sent to the browser (see toJSON below). The file is fetched through
    // GET /api/tenants/:id/id-proof, which requires login.
    file: {
      type: new mongoose.Schema(
        {
          key: { type: String, required: true },
          mimeType: { type: String, required: true },
          size: { type: Number, required: true },
          uploadedAt: { type: Date, required: true },
        },
        { _id: false },
      ),
      default: null,
    },
  },
  { _id: false },
);

const tenantSchema = new mongoose.Schema(
  {
    // Head of the family
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, match: /^[6-9]\d{9}$/ },
    occupation: { type: String, trim: true, default: '' },
    nativeAddress: { type: String, trim: true, default: '' },

    members: { type: [memberSchema], default: [] },
    emergencyContact: {
      name: { type: String, trim: true, default: '' },
      phone: { type: String, default: '' },
    },
    idProof: { type: idProofSchema, default: () => ({}) },

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        // The browser only needs to know a file exists and what kind it is.
        const file = ret.idProof?.file;
        if (file) ret.idProof.file = { mimeType: file.mimeType, uploadedAt: file.uploadedAt };
        return ret;
      },
    },
  },
);

export const Tenant = mongoose.model('Tenant', tenantSchema);
