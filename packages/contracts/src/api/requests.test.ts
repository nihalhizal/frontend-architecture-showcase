import { describe, expect, it } from 'vitest';
import { APPROVER_LIMIT_MINOR, decisionBlocker } from './requests.ts';

const request = (overrides: Partial<Parameters<typeof decisionBlocker>[0]> = {}) => ({
  status: 'pending' as const,
  requester: { id: 'usr-req-01', name: 'Robin Hale' },
  total: { amountMinor: 10_000, currency: 'USD' as const },
  ...overrides,
});
const approver = { id: 'usr-apr-01', canApprove: true, isAdmin: false };

describe('decisionBlocker', () => {
  it('lets an approver decide a colleague’s pending request within the limit', () => {
    expect(decisionBlocker(request(), approver)).toBeNull();
  });

  it('explains every reason a decision is not allowed', () => {
    expect(decisionBlocker(request(), { ...approver, canApprove: false })).toMatch(/permission/);
    expect(decisionBlocker(request({ status: 'approved' }), approver)).toMatch(
      /already been decided/,
    );
    expect(decisionBlocker(request(), { ...approver, id: 'usr-req-01' })).toMatch(/your own/);
    expect(
      decisionBlocker(
        request({ total: { amountMinor: APPROVER_LIMIT_MINOR + 1, currency: 'USD' } }),
        approver,
      ),
    ).toMatch(/administrator/);
  });

  it('lets administrators approve above the limit, at the limit everyone can', () => {
    const big = request({ total: { amountMinor: APPROVER_LIMIT_MINOR + 1, currency: 'USD' } });
    expect(decisionBlocker(big, { ...approver, isAdmin: true })).toBeNull();
    const atLimit = request({ total: { amountMinor: APPROVER_LIMIT_MINOR, currency: 'USD' } });
    expect(decisionBlocker(atLimit, approver)).toBeNull();
  });
});
