import {
  DEMO_USERS,
  type Permission,
  PERMISSION_DESCRIPTIONS,
  PERMISSIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  ROLES,
} from '@procura/contracts';
import { useSession } from '@procura/platform';
import { DataTable, type DataTableColumn, Icon, SectionHeader } from '@procura/ui';
import styles from './Admin.module.css';

/**
 * Read-only on purpose: roles are part of the contract, checked by the UI and
 * by the (mock) server alike. Changing them is a code change, not a setting.
 */
export function PermissionsPage() {
  const { user } = useSession();

  const columns: DataTableColumn<Permission>[] = [
    {
      id: 'permission',
      header: 'Permission',
      rowHeader: true,
      width: '40%',
      cell: (permission) => (
        <span className={styles.permissionCell}>
          <code className={styles.code}>{permission}</code>
          <span className={styles.muted}>{PERMISSION_DESCRIPTIONS[permission]}</span>
        </span>
      ),
    },
    ...ROLES.map((role): DataTableColumn<Permission> => ({
      id: role,
      label: role === user.role ? `${ROLE_LABELS[role]} (you)` : ROLE_LABELS[role],
      header: (
        <>
          {ROLE_LABELS[role]}
          {role === user.role && <span className={styles.current}> (you)</span>}
        </>
      ),
      cell: (permission) =>
        ROLE_PERMISSIONS[role].includes(permission) ? (
          <span className={styles.yes}>
            <Icon name="check" size={16} />
            Allowed
          </span>
        ) : (
          <span className={styles.no}>Not allowed</span>
        ),
    })),
  ];

  return (
    <div className={styles.page}>
      <SectionHeader
        tone="admin"
        title="Roles & permissions"
        description="What each demo role may do. The interface hides what a role cannot use, and the mock server refuses it as well."
      />
      <DataTable
        caption="Permissions by role"
        columns={columns}
        rows={PERMISSIONS}
        getRowId={(permission) => permission}
      />
      <section aria-labelledby="personas-title" className={styles.page}>
        <h2 id="personas-title" className={styles.sectionTitle}>
          Demo personas
        </h2>
        <p className={styles.muted}>
          Fictional people, one per role. Switch between them with “Viewing as” in the header.
        </p>
        <ul className={styles.personas}>
          {ROLES.map((role) => (
            <li key={role} className={styles.persona}>
              <span className={styles.personaName}>{DEMO_USERS[role].name}</span>
              <span className={styles.muted}>
                {ROLE_LABELS[role]} · {ROLE_PERMISSIONS[role].length} permissions
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
