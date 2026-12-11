import { z } from 'zod';

/** Demo-only endpoints of the mock backend. */
export const DEMO_API = {
  /** POST, needs flags:manage: restores the seeded request history and clears drafts. */
  reset: '/api/demo/reset',
} as const;

export const DemoResetResponseSchema = z.object({ reset: z.literal(true) });
