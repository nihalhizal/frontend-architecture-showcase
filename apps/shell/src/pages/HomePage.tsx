import { FEATURE_FLAGS, PERMISSIONS, ROLE_LABELS } from '@procura/contracts';
import { useSession } from '@procura/platform';
import { Badge } from '@procura/ui';
import { Link } from 'react-router';
import { MODULE_TONE } from '../app/module-tone.ts';
import { useShell } from '../app/shell-context.ts';
import { useAccess } from '../app/use-access.ts';
import { useDocumentTitle } from '../app/use-document-title.ts';
import styles from './HomePage.module.css';

function flagLabel(key: string) {
  return FEATURE_FLAGS.find((flag) => flag.key === key)?.label ?? key;
}

/**
 * The console's index page: every installed module, whether the current role
 * can open it, and why not. All of it is derived from module manifests.
 */
export function HomePage() {
  const { registry } = useShell();
  const access = useAccess();
  const { user, permissions } = useSession();
  useDocumentTitle(undefined);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Console overview</h1>
        <p className={styles.lead}>
          Signed in as <strong>{user.name}</strong>, {ROLE_LABELS[user.role]}. Each module below
          registers itself with a manifest; what you can open depends on your role and on feature
          flags.
        </p>
      </header>

      <section aria-labelledby="modules-heading">
        <h2 id="modules-heading" className={styles.sectionTitle}>
          Modules
        </h2>
        <ul className={styles.moduleList}>
          {registry.modules.map((module) => {
            const availability = registry.availability(module, access);
            const entries = registry
              .navigation(access)
              .filter((entry) => entry.moduleId === module.id);
            return (
              <li key={module.id} className={styles.moduleRow} data-tone={MODULE_TONE[module.id]}>
                <span className={styles.tab} aria-hidden />
                <div className={styles.moduleMain}>
                  <div className={styles.moduleHeading}>
                    <h3 className={styles.moduleName}>{module.displayName}</h3>
                    <code className={styles.path}>{module.basePath}</code>
                  </div>
                  <p className={styles.moduleDescription}>{module.description}</p>
                  {availability.status === 'available' && (
                    <ul className={styles.links} aria-label={`${module.displayName} pages`}>
                      {entries.map((entry) => (
                        <li key={entry.path}>
                          <Link to={entry.path}>{entry.label}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                  {availability.status === 'forbidden' && (
                    <p className={styles.reason}>Needs {availability.missing.join(', ')}.</p>
                  )}
                  {availability.status === 'disabled' && (
                    <p className={styles.reason}>
                      The “{flagLabel(availability.flag)}” flag is off.
                    </p>
                  )}
                </div>
                <div className={styles.status}>
                  {availability.status === 'available' && (
                    <Badge tone="success" icon="check">
                      Available
                    </Badge>
                  )}
                  {availability.status === 'forbidden' && <Badge tone="warning">No access</Badge>}
                  {availability.status === 'disabled' && <Badge>Turned off</Badge>}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="permissions-heading">
        <h2 id="permissions-heading" className={styles.sectionTitle}>
          Your permissions
        </h2>
        <ul className={styles.permissions}>
          {PERMISSIONS.map((permission) => {
            const granted = permissions.has(permission);
            return (
              <li key={permission} className={granted ? styles.granted : styles.denied}>
                <code>{permission}</code>
                <span>{granted ? 'Granted' : 'Not granted'}</span>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
