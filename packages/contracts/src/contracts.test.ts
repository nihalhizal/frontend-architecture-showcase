import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  type AppEventMap,
  DEFAULT_FLAG_STATE,
  FEATURE_FLAGS,
  type FeatureFlagKey,
  isFeatureFlagKey,
  isPermission,
  isRole,
  PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
} from './index.ts';

describe('permission model', () => {
  it('assigns every permission to the admin role', () => {
    expect([...ROLE_PERMISSIONS.admin].sort()).toEqual([...PERMISSIONS].sort());
  });

  it('only references known permissions and has a label for every role', () => {
    for (const role of ROLES) {
      expect(ROLE_LABELS[role]).toBeTruthy();
      for (const permission of ROLE_PERMISSIONS[role]) {
        expect(isPermission(permission)).toBe(true);
      }
    }
  });

  it('keeps approval separate from request creation', () => {
    expect(ROLE_PERMISSIONS.requester).not.toContain('requests:approve');
    expect(ROLE_PERMISSIONS.approver).not.toContain('requests:create');
  });

  it('narrows unknown values with type guards', () => {
    expect(isRole('approver')).toBe(true);
    expect(isRole('root')).toBe(false);
    expect(isRole(42)).toBe(false);
    expect(isPermission('flags:manage')).toBe(true);
    expect(isPermission('flags:delete')).toBe(false);
  });
});

describe('feature flags', () => {
  it('has unique keys', () => {
    const keys = FEATURE_FLAGS.map((flag) => flag.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('derives the default state from the flag definitions', () => {
    for (const flag of FEATURE_FLAGS) {
      expect(DEFAULT_FLAG_STATE[flag.key]).toBe(flag.defaultValue);
    }
    expect(isFeatureFlagKey('module.admin')).toBe(true);
    expect(isFeatureFlagKey('module.unknown')).toBe(false);
  });

  it('exposes flag keys as a literal union', () => {
    expectTypeOf<'module.catalog'>().toExtend<FeatureFlagKey>();
    expectTypeOf<'not-a-flag'>().not.toExtend<FeatureFlagKey>();
  });
});

describe('event map', () => {
  it('types event payloads per event name', () => {
    expectTypeOf<AppEventMap['requests/item-added']['quantity']>().toEqualTypeOf<number>();
    expectTypeOf<AppEventMap['session/role-changed']['role']>().toEqualTypeOf<
      (typeof ROLES)[number]
    >();
  });
});
