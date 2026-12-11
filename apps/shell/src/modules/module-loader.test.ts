import type { FeatureModule } from '@procura/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createModuleLoader } from './module-loader.ts';

function fixture(load: FeatureModule['load']): FeatureModule {
  return {
    id: 'catalog',
    displayName: 'Catalog',
    description: 'Fixture',
    basePath: '/catalog',
    requiredPermissions: [],
    navigation: [],
    load,
  };
}

describe('module loader', () => {
  it('imports a module once and reuses the result', async () => {
    const load = vi.fn().mockResolvedValue({ default: () => null });
    const loader = createModuleLoader();
    const module = fixture(load);

    const first = loader.load(module);
    const second = loader.load(module);

    expect(second).toBe(first);
    await first;
    expect(load).toHaveBeenCalledOnce();
  });

  it('imports again after eviction', async () => {
    const load = vi.fn().mockResolvedValue({ default: () => null });
    const loader = createModuleLoader();
    const module = fixture(load);

    await loader.load(module);
    loader.evict('catalog');
    await loader.load(module);

    expect(load).toHaveBeenCalledTimes(2);
  });
});
