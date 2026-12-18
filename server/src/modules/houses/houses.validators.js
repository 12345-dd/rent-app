import { z } from 'zod';
import { notEmpty, objectId, optionalText, paise, text } from '../../shared/validation/common.js';
import { ELECTRICITY_TYPES } from './house.model.js';
import { MAX_FLOOR, MIN_FLOOR } from './room.model.js';

const houseFields = {
  name: text('House name', { min: 2, max: 60 }),
  address: optionalText('Address', { max: 200 }),
  electricityType: z.enum(ELECTRICITY_TYPES, {
    error: 'Electricity type must be submeter, shared or none',
  }),
  ratePerUnit: paise('Rate per unit'),
};

export const createHouseSchema = z.object({
  ...houseFields,
  address: houseFields.address.default(''),
  ratePerUnit: houseFields.ratePerUnit.default(0),
});

// PATCH: every field optional, but at least one must be sent.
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
};

export const createRoomSchema = z.object({
  house: objectId,
  ...roomFields,
  floor: roomFields.floor.default(0),
  defaultDeposit: roomFields.defaultDeposit.default(0),
  meterNumber: roomFields.meterNumber.default(''),
});

// `house`, `status` and `currentTenancy` are left out on purpose: unknown
// fields are stripped, so a PATCH can't move a room or fake its status.
export const updateRoomSchema = z.object(roomFields).partial().refine(notEmpty, 'Nothing to update');
