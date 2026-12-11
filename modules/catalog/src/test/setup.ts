import '@testing-library/jest-dom/vitest';
import { createMockServer } from '@procura/mock-api/node';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';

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
