import type { NavIconName } from '@procura/contracts';
import { Icon, type IconName } from '@procura/ui';
import { NavLink } from 'react-router';
import { MODULE_TONE } from '../app/module-tone.ts';
import { useShell } from '../app/shell-context.ts';
import { useAccess } from '../app/use-access.ts';
import styles from './SideNav.module.css';

const NAV_ICONS: Readonly<Record<NavIconName, IconName>> = {
  catalog: 'catalog',
  requests: 'requests',
  approvals: 'approvals',
  admin: 'admin',
  flags: 'flag',
  events: 'activity',
};

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? `${styles.link} ${styles.active}` : styles.link;

/**
 * Navigation built from module manifests, filtered by role and flags. Each
 * module is a thumb-index group in its own tab colour.
 */
export function SideNav({ onNavigate }: { onNavigate?: () => void }) {
  const { registry } = useShell();
  const entries = registry.navigation(useAccess());

  const groups = registry.modules
    .map((module) => ({
      module,
      entries: entries.filter((entry) => entry.moduleId === module.id),
    }))
    .filter((group) => group.entries.length > 0);

  return (
    <div className={styles.nav}>
      <NavLink to="/" end className={linkClass} onClick={onNavigate}>
        <Icon name="inbox" />
        Overview
      </NavLink>
      {groups.map(({ module, entries: groupEntries }) => (
        <section
          key={module.id}
          className={styles.group}
          data-tone={MODULE_TONE[module.id]}
          aria-labelledby={`nav-${module.id}`}
        >
          <h2 id={`nav-${module.id}`} className={styles.groupTitle}>
            <span className={styles.tab} aria-hidden />
            {module.displayName}
          </h2>
          <ul className={styles.list}>
            {groupEntries.map((entry) => (
              <li key={entry.path}>
                <NavLink to={entry.path} end className={linkClass} onClick={onNavigate}>
                  <Icon name={NAV_ICONS[entry.icon]} />
                  {entry.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className={styles.note}>
        Kestrel Supply Co. is fictional. All people, suppliers and prices are synthetic.
      </p>
    </div>
  );
}
