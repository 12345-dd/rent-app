import { z } from 'zod';

// Same rules as server/src/modules/auth/auth.validators.js.
// The client checks give instant feedback; the server checks are the real guard.
export const loginSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Enter your name')
    .max(40, 'Name is too long')
    .regex(/^[\p{L}\p{M} .'-]+$/u, 'Use letters and spaces only'),
  password: z.string().min(1, 'Enter the password'),
});
