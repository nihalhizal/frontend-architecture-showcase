import { ErrorState } from '@procura/ui';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import styles from './pages.module.css';

/** Last line of defence: the shell itself failed, outside any module boundary. */
export function RootErrorPage() {
  const error = useRouteError();
  const detail = isRouteErrorResponse(error)
    ? `${String(error.status)} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'An unknown error was thrown.';

  return (
    <main className={styles.rootError} id="main">
      <ErrorState
        title="The console could not start"
        description={detail}
        retryLabel="Reload the page"
        onRetry={() => {
          window.location.reload();
        }}
      />
    </main>
  );
}
