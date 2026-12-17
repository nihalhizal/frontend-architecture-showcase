import { ROLE_LABELS, shouldPreserveFocus } from '@procura/contracts';
import { DEMO_USERS, useEvent } from '@procura/platform';
import { IconButton, useToast } from '@procura/ui';
import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router';
import { SessionTimeoutDialog } from '../auth/SessionTimeoutDialog.tsx';
import { RoleSwitcher } from './RoleSwitcher.tsx';
import { SideNav } from './SideNav.tsx';
import { ThemeToggle } from './ThemeToggle.tsx';
import styles from './AppLayout.module.css';

/** Moves focus to the main region after client-side navigation, like a page load would. */
function useFocusMainOnNavigate(main: React.RefObject<HTMLElement | null>) {
  const location = useLocation();
  const pathname = location.pathname;
  const state: unknown = location.state;
  const previous = useRef(pathname);
  useEffect(() => {
    if (previous.current === pathname) return;
    previous.current = pathname;
    if (shouldPreserveFocus(state)) return;
    main.current?.focus({ preventScroll: false });
  }, [pathname, state, main]);
}

export function AppLayout() {
  const toast = useToast();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  useFocusMainOnNavigate(main);

  useEvent('session/role-changed', ({ role }) => {
    toast.show({
      tone: 'info',
      title: `Now viewing as ${DEMO_USERS[role].name}`,
      description: `${ROLE_LABELS[role]} permissions apply across the console.`,
    });
  });
  useEvent('notifications/toast', ({ tone, message }) => {
    toast.show({ tone, title: message });
  });

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className={styles.app}>
      <a className={styles.skipLink} href="#main">
        Skip to content
      </a>
      <header className={styles.topbar}>
        <IconButton
          ref={menuButton}
          icon={menuOpen ? 'x' : 'menu'}
          label={menuOpen ? 'Close navigation' : 'Open navigation'}
          className={`${styles.onShell} ${styles.menuButton}`}
          aria-expanded={menuOpen}
          aria-controls="primary-nav"
          onClick={() => {
            setMenuOpen((open) => !open);
          }}
        />
        <Link to="/" className={styles.brand}>
          Procura
          <span className={styles.brandSub}>Kestrel Supply Co.</span>
        </Link>
        <div className={styles.tools}>
          <RoleSwitcher className={styles.roleSwitcher} />
          <ThemeToggle className={styles.onShell} />
        </div>
      </header>
      <div className={styles.body}>
        <nav
          id="primary-nav"
          aria-label="Primary"
          className={styles.sidebar}
          data-open={menuOpen || undefined}
        >
          <SideNav
            onNavigate={() => {
              setMenuOpen(false);
            }}
          />
        </nav>
        <main id="main" ref={main} tabIndex={-1} className={styles.main}>
          <Outlet />
        </main>
      </div>
      <SessionTimeoutDialog />
    </div>
  );
}
