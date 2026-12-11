import { isRole, ROLE_LABELS, ROLES } from '@procura/contracts';
import { DEMO_USERS, usePlatform, useSession } from '@procura/platform';
import { SelectField } from '@procura/ui';

const OPTIONS = ROLES.map((role) => ({
  value: role,
  label: `${DEMO_USERS[role].name} · ${ROLE_LABELS[role]}`,
}));

/** Demo-only sign-in: pick a persona to see the console through that role. */
export function RoleSwitcher({ className }: { className?: string }) {
  const { session } = usePlatform();
  const { user } = useSession();
  return (
    <SelectField
      label="Viewing as"
      hideLabel
      size="sm"
      className={className}
      options={OPTIONS}
      value={user.role}
      onChange={(event) => {
        if (isRole(event.target.value)) session.switchRole(event.target.value);
      }}
    />
  );
}
