import { describe, expect, it } from 'vitest';
import { appRegistry } from '../app/modules.ts';
import { destinationAfterSignIn, loginPathFor } from './landing.ts';

const allOn = () => true;
const go = (returnTo: string | null, role: 'requester' | 'approver' | 'admin' = 'requester') =>
  destinationAfterSignIn(returnTo, role, appRegistry, allOn);

describe('destination after sign-in', () => {
  it('sends each role to its landing page without a returnTo', () => {
    expect(go(null, 'requester')).toBe('/catalog');
    expect(go(null, 'approver')).toBe('/requests/approvals');
    expect(go(null, 'admin')).toBe('/admin');
  });

  it('returns to a page the role can open, keeping its query', () => {
    expect(go('/catalog?q=gloves&page=2')).toBe('/catalog?q=gloves&page=2');
    expect(go('/requests/approvals?status=pending', 'approver')).toBe(
      '/requests/approvals?status=pending',
    );
  });

  it('falls back to the landing page when the role cannot open the returnTo', () => {
    expect(go('/admin/flags', 'requester')).toBe('/catalog');
    expect(
      destinationAfterSignIn(
        '/requests',
        'requester',
        appRegistry,
        (flag) => flag !== 'module.requests',
      ),
    ).toBe('/catalog');
  });

  it.each([
    'https://example.com/',
    '//example.com/x',
    '/\\example.com',
    'javascript:alert(1)',
    '/login',
  ])('never follows %s', (returnTo) => {
    expect(go(returnTo)).toBe('/catalog');
  });
});

describe('login path', () => {
  it('carries the current page, encoded', () => {
    expect(loginPathFor({ pathname: '/catalog', search: '?q=a b', hash: '' })).toBe(
      '/login?returnTo=%2Fcatalog%3Fq%3Da%20b',
    );
    expect(loginPathFor({ pathname: '/', search: '', hash: '' })).toBe('/login');
  });
});
