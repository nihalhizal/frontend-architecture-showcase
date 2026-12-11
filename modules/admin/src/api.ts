import { DEMO_API, DemoResetResponseSchema } from '@procura/contracts/api';
import { requestJson } from '@procura/platform';

export const resetDemoData = (userId: string) =>
  requestJson(DEMO_API.reset, {
    schema: DemoResetResponseSchema,
    method: 'POST',
    userId,
    service: 'demo',
  });
