import type { FeatureFlagKey, FeatureModule, Permission } from '@procura/contracts';
import { describe, expect, it } from 'vitest';
import {
  type AccessContext,
  createModuleRegistry,
  ModuleRegistryError,
} from './module-registry.ts';

const EmptyView = () => null;

function makeModule(overrides: Partial<FeatureModule> = {}): FeatureModule {
  return {
    id: 'catalog',
    displayName: 'Catalog',
    description: 'Browse products',
    basePath: '/catalog',
    requiredPermissions: ['catalog:read'],
    navigation: [{ label: 'Catalog', path: '/catalog', icon: 'catalog' }],
    load: () => Promise.resolve({ default: EmptyView }),
    ...overrides,
  };
}

const requestsModule = makeModule({
  id: 'requests',
  displayName: 'Requests',
  basePath: '/requests',
  requiredPermissions: ['requests:read'],
  featureFlag: 'module.requests',
  navigation: [
    { label: 'My requests', path: '/requests', icon: 'requests' },
    {
      label: 'Approvals',
      path: '/requests/approvals',
      icon: 'approvals',
      requires: ['requests:approve'],
    },
  ],
});

function access(
  permissions: readonly Permission[],
  disabledFlags: readonly FeatureFlagKey[] = [],
): AccessContext {
  return {
    can: (permission) => permissions.includes(permission),
    isEnabled: (flag) => !disabledFlags.includes(flag),
  };
}

describe('createModuleRegistry validation', () => {
  it('rejects duplicate module ids', () => {
    expect(() => createModuleRegistry([makeModule(), makeModule({ basePath: '/other' })])).toThrow(
      ModuleRegistryError,
    );
  });

  it('rejects duplicate or malformed base paths', () => {
    expect(() => createModuleRegistry([makeModule(), makeModule({ id: 'requests' })])).toThrowError(
      /Duplicate basePath/,
    );
    expect(() => createModuleRegistry([makeModule({ basePath: '/Catalog/items' })])).toThrowError(
      /invalid basePath/,
    );
  });

  it('rejects navigation items outside the module base path', () => {
    expect(() =>
      createModuleRegistry([
        makeModule({ navigation: [{ label: 'Rogue', path: '/admin', icon: 'admin' }] }),
      ]),
    ).toThrowError(/outside module "catalog"/);
  });
});

describe('module registry queries', () => {
  const registry = createModuleRegistry([makeModule(), requestsModule]);

  it('finds the owning module by path without prefix collisions', () => {
    expect(registry.findByPath('/catalog')?.id).toBe('catalog');
    expect(registry.findByPath('/catalog/items/42')?.id).toBe('catalog');
    expect(registry.findByPath('/catalogue')).toBeUndefined();
    expect(registry.get('requests')).toBe(requestsModule);
  });

  it('reports availability: disabled by flag takes precedence over permissions', () => {
    expect(registry.availability(requestsModule, access([], ['module.requests']))).toEqual({
      status: 'disabled',
      flag: 'module.requests',
    });
    expect(registry.availability(requestsModule, access([]))).toEqual({
      status: 'forbidden',
      missing: ['requests:read'],
    });
    expect(registry.availability(requestsModule, access(['requests:read']))).toEqual({
      status: 'available',
    });
  });

  it('builds navigation from available modules and per-item permissions', () => {
    const requesterNav = registry.navigation(access(['catalog:read', 'requests:read']));
    expect(requesterNav.map((entry) => entry.label)).toEqual(['Catalog', 'My requests']);

    const approverNav = registry.navigation(
      access(['catalog:read', 'requests:read', 'requests:approve']),
    );
    expect(approverNav.map((entry) => `${entry.moduleId}:${entry.label}`)).toEqual([
      'catalog:Catalog',
      'requests:My requests',
      'requests:Approvals',
    ]);

    const flagOff = registry.navigation(
      access(['catalog:read', 'requests:read'], ['module.requests']),
    );
    expect(flagOff.map((entry) => entry.moduleId)).toEqual(['catalog']);
  });
});
