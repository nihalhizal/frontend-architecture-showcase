import { useAuth } from '@procura/platform';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import { LOGIN_PATH, loginPathFor } from './landing.ts';

/**
 * Guards everything behind sign-in. When the session ends (sign-out, a
 * refused refresh token, inactivity) the visitor goes to the sign-in page,
 * which brings them back here afterwards.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, endReason } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    // Nothing fetched for the previous user may be shown to the next one.
    if (status === 'signed-out') queryClient.clear();
  }, [status, queryClient]);

  if (status === 'signed-out') {
    // Someone who chose to sign out is not sent back to where they were.
    const to = endReason === 'signed-out' ? LOGIN_PATH : loginPathFor(location);
    return <Navigate to={to} replace />;
  }
  return children;
}
