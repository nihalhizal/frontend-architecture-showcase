import {
  type FeatureFlagKey,
  FEATURE_FLAGS,
  type FeatureModule,
  type Permission,
  ROLE_LABELS,
} from '@procura/contracts';
import { usePlatform, useSession } from '@procura/platform';
import { Button, EmptyState, useToast } from '@procura/ui';
import { Link } from 'react-router';
import styles from './pages.module.css';

export function ModuleForbiddenPage({
  module,
  missing,
}: {
  module: FeatureModule;
  missing: readonly Permission[];
}) {
  const { user } = useSession();
  return (
    <div className={styles.statusPage}>
      <h1 className={styles.statusTitle}>You don’t have access to {module.displayName}</h1>
      <EmptyState
        icon="user"
        title={`${user.name} is signed in as ${ROLE_LABELS[user.role]}`}
        description={
          <>
            This module needs{' '}
            {missing.map((permission, index) => (
              <span key={permission}>
                {index > 0 && ', '}
                <code className={styles.code}>{permission}</code>
              </span>
            ))}
            . Switch to another role in the header to explore it.
          </>
        }
        action={
          <Link className={styles.textLink} to="/">
            Go to the overview
          </Link>
        }
      />
    </div>
  );
}

export function ModuleDisabledPage({
  module,
  flag,
}: {
  module: FeatureModule;
  flag: FeatureFlagKey;
}) {
  const { flags } = usePlatform();
  const toast = useToast();
  const label = FEATURE_FLAGS.find((definition) => definition.key === flag)?.label ?? flag;

  return (
    <div className={styles.statusPage}>
      <h1 className={styles.statusTitle}>{module.displayName} is turned off</h1>
      <EmptyState
        icon="flag"
        title={`The “${label}” flag is off in this browser`}
        description="Feature flags are stored locally, so only you see this change. Restoring the defaults turns every module back on."
        action={
          <Button
            variant="primary"
            leadingIcon="refresh"
            onClick={() => {
              flags.reset();
              toast.show({ tone: 'success', title: 'Feature flags restored to defaults' });
            }}
          >
            Restore default flags
          </Button>
        }
      />
    </div>
  );
}
