import { z } from 'zod';
import { notEmpty, objectId, optionalText, paise, text } from '../../shared/validation/common.js';
import { ELECTRICITY_TYPES, PROPERTY_TYPES } from './house.model.js';
import { MAX_FLOOR, MIN_FLOOR } from './room.model.js';

const houseFields = {
  name: text('House name', { min: 2, max: 60 }),
  address: optionalText('Address', { max: 200 }),
  electricityType: z.enum(ELECTRICITY_TYPES, {
    error: 'Electricity type must be submeter, shared or none',
  }),
  ratePerUnit: paise('Rate per unit'),
};

// The single unit of a flat, sent together with the house.
const flatUnitSchema = z.object({
  defaultRent: paise('Rent').min(100, 'Rent must be at least ₹1'),
  defaultDeposit: paise('Deposit').default(0),
  meterNumber: optionalText('Meter number', { max: 30 }).default(''),
});

export const createHouseSchema = z
  .object({
    ...houseFields,
    address: houseFields.address.default(''),
    ratePerUnit: houseFields.ratePerUnit.default(0),
    type: z.enum(PROPERTY_TYPES, { error: 'Type must be rowHouse or flat' }).default('rowHouse'),
    // Checked below, and only for a flat: a row house gets its rooms one by one.
    flat: z.unknown().optional(),
  })
  .transform(({ flat, ...house }, ctx) => {
    if (house.type !== 'flat') return house;

    if (flat === undefined) {
      ctx.addIssue({ code: 'custom', path: ['flat'], message: 'Enter the rent of the flat' });
      return z.NEVER;
    }
    const unit = flatUnitSchema.safeParse(flat);
    if (!unit.success) {
      for (const issue of unit.error.issues) {
        ctx.addIssue({ ...issue, path: ['flat', ...issue.path] });
      }
      return z.NEVER;
    }
    return { ...house, flat: unit.data };
  });

// PATCH: every field optional, but at least one must be sent.
// `type` is not here: a row house with rooms can't simply become a flat.
export const updateHouseSchema = z
  .object(houseFields)
  .partial()
  .refine(notEmpty, 'Nothing to update');

const roomFields = {
  name: text('Room name', { max: 40 }),
  floor: z
    .number({ error: 'Floor is required' })
    .int('Floor must be a whole number')
    .min(MIN_FLOOR, 'Choose ground, 1st, 2nd or 3rd floor')
    .max(MAX_FLOOR, 'Choose ground, 1st, 2nd or 3rd floor'),
  defaultRent: paise('Rent').min(100, 'Rent must be at least ₹1'),
  defaultDeposit: paise('Deposit'),
  meterNumber: optionalText('Meter number', { max: 30 }),
  ownMeter: z.boolean({ error: 'Own meter must be yes or no' }),
  // Own-meter rooms in a shared house: the price of one unit on that meter.
  ratePerUnit: paise('Rate per unit'),
};

export const createRoomSchema = z.object({
  house: objectId,
  ...roomFields,
  floor: roomFields.floor.default(0),
  defaultDeposit: roomFields.defaultDeposit.default(0),
  meterNumber: roomFields.meterNumber.default(''),
  ownMeter: roomFields.ownMeter.default(false),
  ratePerUnit: roomFields.ratePerUnit.default(0),
});

// `house`, `status` and `currentTenancy` are left out on purpose: unknown
// fields are stripped, so a PATCH can't move a room or fake its status.
export const updateRoomSchema = z.object(roomFields).partial().refine(notEmpty, 'Nothing to update');
