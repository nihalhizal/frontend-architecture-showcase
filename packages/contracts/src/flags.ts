/**
 * Feature flags known to the platform. Adding a flag is a contract change:
 * it is declared here once, with its default, and every consumer gets
 * type-checked access to it.
 */
export interface FeatureFlagDefinition {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly defaultValue: boolean;
}

export const FEATURE_FLAGS = [
  {
    key: 'module.catalog',
    label: 'Catalog module',
    description: 'Show the product catalog module in the console.',
    defaultValue: true,
  },
  {
    key: 'module.requests',
    label: 'Requests module',
    description: 'Show the purchase requests module in the console.',
    defaultValue: true,
  },
  {
    key: 'module.admin',
    label: 'Admin module',
    description: 'Show the administration module in the console.',
    defaultValue: true,
  },
  {
    key: 'demo.crash-catalog',
    label: 'Simulate catalog crash',
    description:
      'Make the catalog module throw while rendering, to demonstrate that the shell isolates module failures.',
    defaultValue: false,
  },
] as const satisfies readonly FeatureFlagDefinition[];

export type FeatureFlagKey = (typeof FEATURE_FLAGS)[number]['key'];

export type FeatureFlagState = Readonly<Record<FeatureFlagKey, boolean>>;

export const DEFAULT_FLAG_STATE: FeatureFlagState = Object.fromEntries(
  FEATURE_FLAGS.map((flag) => [flag.key, flag.defaultValue]),
) as FeatureFlagState;

export function isFeatureFlagKey(value: unknown): value is FeatureFlagKey {
  return typeof value === 'string' && FEATURE_FLAGS.some((flag) => flag.key === value);
}
