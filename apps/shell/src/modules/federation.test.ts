import { adminModule, adminRemote } from '@procura/module-admin';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fromRemote, isFeatureModuleEntry } from './remote-module.ts';

const runtime = vi.hoisted(() => ({ registerRemotes: vi.fn(), loadRemote: vi.fn() }));
vi.mock('@module-federation/runtime', () => runtime);

const source = { ...adminRemote, url: 'https://admin.example.test/remoteEntry.js' };
const Screen = () => null;

describe('fromRemote', () => {
  it('keeps the manifest from the shell and only swaps the loader', async () => {
    const loadEntry = vi.fn(() => Promise.resolve({ default: Screen }));
    const federated = fromRemote(adminModule, source, loadEntry);

    expect({ ...federated, load: undefined }).toEqual({ ...adminModule, load: undefined });
    await expect(federated.load()).resolves.toEqual({ default: Screen });
    expect(loadEntry).toHaveBeenCalledWith(source);
  });

  it('recognises a module entry', () => {
    expect(isFeatureModuleEntry({ default: Screen })).toBe(true);
    expect(isFeatureModuleEntry({ default: 'Screen' })).toBe(false);
    expect(isFeatureModuleEntry(null)).toBe(false);
  });
});

describe('loadFederatedEntry', () => {
  beforeEach(() => {
    vi.resetModules();
    runtime.registerRemotes.mockReset();
    runtime.loadRemote.mockReset();
  });

  const loader = () => import('./federated-loader.ts');

  it('registers the remote once and loads the exposed entry', async () => {
    runtime.loadRemote.mockResolvedValue({ default: Screen });
    const { loadFederatedEntry } = await loader();

    await loadFederatedEntry(source);
    await loadFederatedEntry(source);

    expect(runtime.registerRemotes).toHaveBeenCalledTimes(1);
    expect(runtime.registerRemotes).toHaveBeenCalledWith(
      [{ name: 'procura_admin', entry: source.url, type: 'module' }],
      { force: false },
    );
    expect(runtime.loadRemote).toHaveBeenCalledWith('procura_admin/entry');
  });

  it('rejects an exposed module that is not a module entry', async () => {
    runtime.loadRemote.mockResolvedValue({ somethingElse: true });
    const { loadFederatedEntry } = await loader();
    await expect(loadFederatedEntry(source)).rejects.toThrow(
      'Remote "procura_admin/entry" did not provide a module entry (a default component).',
    );
  });

  it('re-registers with force after a failure, so "Try again" refetches', async () => {
    runtime.loadRemote
      .mockRejectedValueOnce(new Error('remoteEntry.js could not be loaded'))
      .mockResolvedValue({ default: Screen });
    const { loadFederatedEntry } = await loader();

    await expect(loadFederatedEntry(source)).rejects.toThrow('remoteEntry.js could not be loaded');
    await expect(loadFederatedEntry(source)).resolves.toEqual({ default: Screen });
    expect(runtime.registerRemotes).toHaveBeenLastCalledWith(expect.any(Array), { force: true });
  });
});
