import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

/**
 * All environment variables are validated once, at startup.
 * If something is missing or malformed the server refuses to start with a
 * clear message, instead of failing later in some random request.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  // The one password everyone in the family uses to log in.
  APP_PASSWORD: z.string().min(5, 'APP_PASSWORD must be at least 5 characters long'),
  // The only people who can log in, comma separated: "Mayur, Papa, Aai, Dada".
  APP_USERS: z
    .string({ error: 'APP_USERS is required: the names that can log in, comma separated' })
    .transform((text) =>
      text
        .split(',')
        .map((name) => name.trim().replace(/\s+/g, ' '))
        .filter(Boolean),
    )
    .pipe(
      z
        .array(
          z
            .string()
            .min(2, 'each name needs at least 2 letters')
            .max(40, 'each name can be at most 40 characters')
            .regex(/^[\p{L}\p{M} .'-]+$/u, 'names can only contain letters and spaces'),
        )
        .min(1, 'add at least one name')
        .max(4, 'at most 4 people can use the app')
        .refine(
          (names) => new Set(names.map((n) => n.toLowerCase())).size === names.length,
          'a name is listed twice',
        ),
    ),
  // Shown as "Admin" (names from APP_USERS, comma separated). Everyone else is a "Family member".
  APP_ADMINS: z
    .string()
    .default('')
    .transform((text) =>
      text
        .split(',')
        .map((name) => name.trim().replace(/\s+/g, ' '))
        .filter(Boolean),
    ),
  // The site allowed to call the API (CORS). A browser sends it without a
  // trailing "/", so one pasted with it ("https://x.vercel.app/") is trimmed.
  CLIENT_ORIGIN: z
    .url()
    .default('http://localhost:5174')
    .transform((url) => url.replace(/\/+$/, '')),
});

const parsed = envSchema
  .superRefine((env, ctx) => {
    const users = new Set(env.APP_USERS.map((n) => n.toLowerCase()));
    for (const name of env.APP_ADMINS) {
      if (!users.has(name.toLowerCase())) {
        ctx.addIssue({ code: 'custom', path: ['APP_ADMINS'], message: `"${name}" is not in APP_USERS` });
      }
    }
  })
  .safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
