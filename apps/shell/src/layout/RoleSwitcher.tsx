import { isRole, ROLE_LABELS, ROLES } from '@procura/contracts';
import { DEMO_USERS, usePlatform, useSession } from '@procura/platform';
import { Button, SelectField, useToast } from '@procura/ui';
import { useState } from 'react';
import styles from './AppLayout.module.css';

const OPTIONS = ROLES.map((role) => ({
  value: role,
  label: `${DEMO_USERS[role].name} · ${ROLE_LABELS[role]}`,
}));

/**
 * Demo-only: sign in as another fictional user without the sign-in page.
 * Each change is a real sign-in against the mock API, with new tokens.
 */
export function RoleSwitcher({ className }: { className?: string }) {
  const { auth } = usePlatform();
  const { user } = useSession();
  const toast = useToast();
  const [switching, setSwitching] = useState(false);
  return (
    <div className={styles.account}>
      <SelectField
        label="Signed in as"
        hideLabel
        size="sm"
        className={className}
        options={OPTIONS}
        value={user.role}
        disabled={switching}
        onChange={(event) => {
          const role = event.target.value;
          if (!isRole(role)) return;
          setSwitching(true);
          auth
            .signIn(DEMO_USERS[role].id)
            .catch(() => {
              toast.show({ tone: 'danger', title: 'Could not switch user. Try again.' });
            })
            .finally(() => {
              setSwitching(false);
            });
        }}
      />
      <Button
        size="sm"
        variant="ghost"
        leadingIcon="sign-out"
        className={styles.onShell}
        onClick={() => {
          void auth.signOut();
        }}
      >
        <span className={styles.signOutText}>Sign out</span>
      </Button>
    </div>
  );
}
