import { DEMO_API, DemoResetResponseSchema } from '@procura/contracts/api';
import { requestJson } from '@procura/platform';

export const resetDemoData = () =>
  requestJson(DEMO_API.reset, {
    schema: DemoResetResponseSchema,
    method: 'POST',
    service: 'demo',
  });
