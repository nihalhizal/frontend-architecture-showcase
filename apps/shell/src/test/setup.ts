import '@testing-library/jest-dom/vitest';
import { createMockServer } from '@procura/mock-api/node';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

// Modules fetch real data in shell tests; serve it from the same mock API as the browser.
export const mockServer = createMockServer();

beforeAll(() => {
  mockServer.listen({ onUnhandledFrame: 'error' });
});

afterEach(() => {
  cleanup();
  mockServer.resetHandlers();
  mockServer.resetData();
});

afterAll(() => {
  mockServer.close();
});
