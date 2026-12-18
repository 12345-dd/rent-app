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
  CLIENT_ORIGIN: z.url().default('http://localhost:5173'),
  // Private folder for ID proof photos, relative to the server folder. Never served publicly.
  UPLOAD_DIR: z.string().min(1).default('uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
