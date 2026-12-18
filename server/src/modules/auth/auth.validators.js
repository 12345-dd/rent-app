import { z } from 'zod';
import { collapseSpaces } from '../../shared/utils/text.js';

export const loginSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    // Collapse repeated spaces so "Mayur   Patil" is stored as "Mayur Patil".
    .transform(collapseSpaces)
    .pipe(
      z
        .string()
        .min(2, 'Name must be at least 2 letters')
        .max(40, 'Name must be at most 40 characters')
        // Letters from any language (so Hindi/Marathi names work), spaces, . ' -
        .regex(/^[\p{L}\p{M} .'-]+$/u, 'Name can only contain letters and spaces'),
    ),
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required').max(200),
});
