import { z } from 'zod';
import { type AuthTokens, DEMO_TIMING_IDS } from '../auth.ts';
import { ROLES } from '../permissions.ts';

export {
  AUTH_API,
  AUTH_ERROR_CODES,
  DEMO_TIMING_IDS,
  DEMO_TIMINGS,
  type DemoTiming,
  type DemoTimingId,
} from '../auth.ts';

export const DemoTimingIdSchema = z.enum(DEMO_TIMING_IDS);

export const LoginBodySchema = z.object({
  userId: z.string().min(1),
  timing: DemoTimingIdSchema.default('standard'),
});
export type LoginBody = z.input<typeof LoginBodySchema>;

export const RefreshBodySchema = z.object({ refreshToken: z.string().min(1) });
export type RefreshBody = z.infer<typeof RefreshBodySchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.enum(ROLES),
});

export const TokenResponseSchema = z.object({
  accessToken: z.string(),
  /** Epoch milliseconds. */
  accessExpiresAt: z.number(),
  refreshToken: z.string(),
  refreshExpiresAt: z.number(),
  timing: DemoTimingIdSchema,
  user: AuthUserSchema,
});
export type TokenResponse = z.infer<typeof TokenResponseSchema>;

// The schema and the dependency-free AuthTokens type must describe the same payload.
type SamePayload = [TokenResponse, AuthTokens] extends [AuthTokens, TokenResponse] ? true : false;
const tokenTypesMatch: SamePayload = true;
void tokenTypesMatch;

export const LogoutResponseSchema = z.object({ signedOut: z.literal(true) });
