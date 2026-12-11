import type { AccessContext } from '@procura/platform';
import { useFlags, useSession } from '@procura/platform';
import { useMemo } from 'react';

/**
 * Access decisions for the current visitor, recomputed whenever the role or a
 * flag changes so navigation and guards update without a reload.
 */
export function useAccess(): AccessContext {
  const session = useSession();
  const flags = useFlags();
  return useMemo(
    () => ({
      can: (permission) => session.permissions.has(permission),
      isEnabled: (flag) => flags[flag],
    }),
    [session, flags],
  );
}
