import { z } from 'zod';
import { rupeesField } from '../../shared/validation/money';
import { MAX_FLOOR, MIN_FLOOR } from './constants';

// Same rules as server/src/modules/houses/houses.validators.js.
// Form inputs are text; after validation, money fields are paise.

/**
 * `isNew`: the type and the flat's rent/deposit/meter are only asked when the
 * house is created (a flat's unit is edited like a room afterwards).
 */
export const houseFormSchema = (isNew) =>
  z
    .object({
      type: z.enum(['rowHouse', 'flat']),
      name: z.string().trim().min(2, 'Enter the name').max(60, 'Name is too long'),
      address: z.string().trim().max(200, 'Address is too long'),
      electricityType: z.enum(['submeter', 'shared', 'none']),
      ratePerUnit: rupeesField('rate per unit', { required: false }),
      flatRent: rupeesField('rent', { required: false }),
      flatDeposit: rupeesField('deposit', { required: false }),
      flatMeter: z.string().trim().max(30, 'Meter number is too long'),
    })
    .superRefine((data, ctx) => {
      // Submeter: every room's rate. Shared: the main meter's rate.
      if (data.electricityType !== 'none' && data.ratePerUnit <= 0) {
        ctx.addIssue({
          code: 'custom',
          path: ['ratePerUnit'],
          message: 'Enter the price of one unit, e.g. 9.50',
        });
      }
      if (isNew && data.type === 'flat' && data.flatRent < 100) {
        ctx.addIssue({ code: 'custom', path: ['flatRent'], message: 'Enter the monthly rent' });
      }
    });

/** Form values -> the body the API expects. */
export function toHousePayload(data, isNew) {
  const house = {
    name: data.name,
    address: data.address,
    electricityType: data.electricityType,
    ratePerUnit: data.ratePerUnit,
  };
  if (!isNew) return house;
  if (data.type !== 'flat') return { ...house, type: 'rowHouse' };
  return {
    ...house,
    type: 'flat',
    flat: {
      defaultRent: data.flatRent,
      defaultDeposit: data.flatDeposit,
      meterNumber: data.flatMeter,
    },
  };
}

export const roomFormSchema = z
  .object({
  name: z.string().trim().min(1, 'Enter the room name').max(40, 'Name is too long'),
  // The <select> is registered with valueAsNumber, so this arrives as a number.
  floor: z.number({ error: 'Choose a floor' }).int().min(MIN_FLOOR).max(MAX_FLOOR),
  defaultRent: rupeesField('rent', { min: 100 }),
  defaultDeposit: rupeesField('deposit', { required: false }),
  meterNumber: z.string().trim().max(30, 'Meter number is too long'),
  // Radio cards give 'main' or 'own'; the API wants true/false.
  ownMeter: z.enum(['main', 'own']).transform((v) => v === 'own'),
  // Own-meter rooms only: the price of one unit on that meter.
  ratePerUnit: rupeesField('rate per unit', { required: false }),
  })
  .superRefine((data, ctx) => {
    if (data.ownMeter && data.ratePerUnit <= 0) {
      ctx.addIssue({ code: 'custom', path: ['ratePerUnit'], message: 'Enter the price of one unit, e.g. 10' });
    }
  })
  // Only an own-meter room has its own rate.
  .transform((data) => ({ ...data, ratePerUnit: data.ownMeter ? data.ratePerUnit : 0 }));
