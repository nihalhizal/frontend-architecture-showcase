import type {
  FeatureFlagKey,
  FeatureModule,
  ModuleId,
  NavItem,
  Permission,
} from '@procura/contracts';

export interface AccessContext {
  can(permission: Permission): boolean;
  isEnabled(flag: FeatureFlagKey): boolean;
}

export type ModuleAvailability =
  | { readonly status: 'available' }
  | { readonly status: 'disabled'; readonly flag: FeatureFlagKey }
  | { readonly status: 'forbidden'; readonly missing: readonly Permission[] };

export interface NavEntry extends NavItem {
  readonly moduleId: ModuleId;
}

export interface ModuleRegistry {
  readonly modules: readonly FeatureModule[];
  get(id: ModuleId): FeatureModule | undefined;
  /** The module whose basePath owns the pathname, if any. */
  findByPath(pathname: string): FeatureModule | undefined;
  availability(module: FeatureModule, access: AccessContext): ModuleAvailability;
  /** Navigation entries the current user may see, in registration order. */
  navigation(access: AccessContext): NavEntry[];
}

export class ModuleRegistryError extends Error {
  override readonly name = 'ModuleRegistryError';
}

const BASE_PATH_PATTERN = /^\/[a-z0-9-]+$/;

function ownsPath(basePath: string, pathname: string): boolean {
  return pathname === basePath || pathname.startsWith(`${basePath}/`);
}

function validate(modules: readonly FeatureModule[]): void {
  const ids = new Set<string>();
  const basePaths = new Set<string>();

  for (const module of modules) {
    if (ids.has(module.id)) {
      throw new ModuleRegistryError(`Duplicate module id "${module.id}".`);
    }
    ids.add(module.id);

    if (!BASE_PATH_PATTERN.test(module.basePath)) {
      throw new ModuleRegistryError(
        `Module "${module.id}" has invalid basePath "${module.basePath}". Use a single lowercase segment such as "/catalog".`,
      );
    }
    if (basePaths.has(module.basePath)) {
      throw new ModuleRegistryError(`Duplicate basePath "${module.basePath}".`);
    }
    basePaths.add(module.basePath);

    for (const item of module.navigation) {
      if (!ownsPath(module.basePath, item.path)) {
        throw new ModuleRegistryError(
          `Navigation item "${item.label}" (${item.path}) is outside module "${module.id}" basePath ${module.basePath}.`,
        );
      }
    }
  }
}

/**
 * Builds the shell's view of all feature modules. Manifests are validated
 * up front, so a misconfigured module fails fast at startup (and in tests)
 * instead of producing broken navigation at runtime.
 */
export function createModuleRegistry(modules: readonly FeatureModule[]): ModuleRegistry {
  validate(modules);

  const availability = (module: FeatureModule, access: AccessContext): ModuleAvailability => {
    if (module.featureFlag && !access.isEnabled(module.featureFlag)) {
      return { status: 'disabled', flag: module.featureFlag };
    }
    const missing = module.requiredPermissions.filter((permission) => !access.can(permission));
    return missing.length > 0 ? { status: 'forbidden', missing } : { status: 'available' };
  };

  return {
    modules,
    get: (id) => modules.find((module) => module.id === id),
    findByPath: (pathname) => modules.find((module) => ownsPath(module.basePath, pathname)),
    availability,
    navigation(access) {
      return modules
        .filter((module) => availability(module, access).status === 'available')
        .flatMap((module) =>
          module.navigation
            .filter((item) => (item.requires ?? []).every((permission) => access.can(permission)))
            .map((item) => ({ ...item, moduleId: module.id })),
        );
    },
  };
}
