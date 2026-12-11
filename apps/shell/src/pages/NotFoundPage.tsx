import { EmptyState } from '@procura/ui';
import { Link, useLocation } from 'react-router';
import { useDocumentTitle } from '../app/use-document-title.ts';
import styles from './pages.module.css';

export function NotFoundPage() {
  const { pathname } = useLocation();
  useDocumentTitle('Page not found');
  return (
    <div className={styles.statusPage}>
      <h1 className={styles.statusTitle}>Page not found</h1>
      <EmptyState
        icon="search"
        title={
          <>
            Nothing lives at <code className={styles.code}>{pathname}</code>
          </>
        }
        description="The link may be out of date, or the page belongs to a module that is not installed."
        action={
          <Link className={styles.textLink} to="/">
            Go to the overview
          </Link>
        }
      />
    </div>
  );
}
