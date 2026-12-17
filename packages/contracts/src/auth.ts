import type { Role } from './permissions.ts';

/**
 * Mock authentication contract. The mock API issues opaque random tokens;
 * nothing here is a security mechanism. It exists to exercise token handling
 * in the client: short-lived access tokens, refresh with rotation, expiry and
 * an idle timeout. Dependency-free so the shell can use it in its first load;
 * the zod schemas for these payloads live in `@procura/contracts/api`.
 */
export const AUTH_API = {
  /** POST { userId, timing }: signs in as a demo user. */
  login: '/api/auth/login',
  /** POST { refreshToken }: new token pair; the old refresh token stops working. */
  refresh: '/api/auth/refresh',
  /** POST { refreshToken }: ends the session. */
  logout: '/api/auth/logout',
} as const;

export const DEMO_TIMING_IDS = ['standard', 'fast'] as const;
export type DemoTimingId = (typeof DEMO_TIMING_IDS)[number];

export interface DemoTiming {
  readonly label: string;
  /** Lifetime of an access token. */
  readonly accessTtlMs: number;
  /** Lifetime of a refresh token, and so of a session without activity on the server. */
  readonly refreshTtlMs: number;
  /** Inactivity after which the warning dialog opens. */
  readonly idleWarningMs: number;
  /** Inactivity after which the visitor is signed out. */
  readonly idleTimeoutMs: number;
}

/** Shared by the mock API (token lifetimes) and the client (idle timer). */
export const DEMO_TIMINGS: Readonly<Record<DemoTimingId, DemoTiming>> = {
  standard: {
    label: 'Standard',
    accessTtlMs: 5 * 60_000,
    refreshTtlMs: 30 * 60_000,
    idleWarningMs: 13 * 60_000,
    idleTimeoutMs: 15 * 60_000,
  },
  fast: {
    label: 'Fast (for trying expiry)',
    accessTtlMs: 30_000,
    refreshTtlMs: 3 * 60_000,
    idleWarningMs: 60_000,
    idleTimeoutMs: 90_000,
  },
};

export interface AuthTokens {
  readonly accessToken: string;
  /** Epoch milliseconds. */
  readonly accessExpiresAt: number;
  readonly refreshToken: string;
  readonly refreshExpiresAt: number;
  readonly timing: DemoTimingId;
  readonly user: { readonly id: string; readonly name: string; readonly role: Role };
}

export function isDemoTimingId(value: unknown): value is DemoTimingId {
  return typeof value === 'string' && (DEMO_TIMING_IDS as readonly string[]).includes(value);
}

/** Error codes the client reacts to. */
export const AUTH_ERROR_CODES = {
  /** Access token missing, unknown or expired: refresh and retry. */
  tokenExpired: 'token_expired',
  /** Refresh token unknown, already used or expired: sign in again. */
  sessionExpired: 'session_expired',
} as const;
