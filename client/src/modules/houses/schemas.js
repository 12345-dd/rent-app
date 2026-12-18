import { z } from 'zod';
import { rupeesField } from '../../shared/validation/money';
import { MAX_FLOOR, MIN_FLOOR } from './constants';

// Same rules as server/src/modules/houses/houses.validators.js.
// Form inputs are text; after validation, money fields are paise.

export const houseFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter the house name').max(60, 'Name is too long'),
    address: z.string().trim().max(200, 'Address is too long'),
    electricityType: z.enum(['submeter', 'shared', 'none']),
    ratePerUnit: rupeesField('rate per unit', { required: false }),
  })
  .superRefine((data, ctx) => {
    if (data.electricityType === 'submeter' && data.ratePerUnit <= 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['ratePerUnit'],
        message: 'Enter the price of one unit, e.g. 9.50',
      });
    }
  });

export const roomFormSchema = z.object({
  name: z.string().trim().min(1, 'Enter the room name').max(40, 'Name is too long'),
  // The <select> is registered with valueAsNumber, so this arrives as a number.
  floor: z.number({ error: 'Choose a floor' }).int().min(MIN_FLOOR).max(MAX_FLOOR),
  defaultRent: rupeesField('rent', { min: 100 }),
  defaultDeposit: rupeesField('deposit', { required: false }),
  meterNumber: z.string().trim().max(30, 'Meter number is too long'),
});
