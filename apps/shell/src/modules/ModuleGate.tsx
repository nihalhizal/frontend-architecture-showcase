import type { FeatureModule, ModuleId } from '@procura/contracts';
import { Skeleton, VisuallyHidden } from '@procura/ui';
import { createElement, Suspense, use } from 'react';
import { useLocation } from 'react-router';
import { useShell } from '../app/shell-context.ts';
import { useAccess } from '../app/use-access.ts';
import { useDocumentTitle } from '../app/use-document-title.ts';
import { ModuleDisabledPage, ModuleForbiddenPage } from '../pages/AccessPages.tsx';
import { ModuleErrorBoundary } from './ModuleErrorBoundary.tsx';
import styles from './ModuleGate.module.css';

function ModuleLoading({ name }: { name: string }) {
  return (
    <div className={styles.loading} role="status">
      <VisuallyHidden>Loading {name}…</VisuallyHidden>
      <Skeleton width="16rem" height="1.75rem" />
      <Skeleton width="28rem" />
      <Skeleton height="12rem" />
    </div>
  );
}

/** Suspends until the module chunk has loaded, then renders its root component. */
function ModuleEntry({ module }: { module: FeatureModule }) {
  const { loader } = useShell();
  const entry = use(loader.load(module));
  return createElement(entry.default);
}

function LoadedModule({ module }: { module: FeatureModule }) {
  const { loader } = useShell();
  const { pathname } = useLocation();

  return (
    <ModuleErrorBoundary
      moduleName={module.displayName}
      resetKey={pathname}
      onReset={() => {
        loader.evict(module.id);
      }}
      onError={(error) => {
        console.error(`[procura] module "${module.id}" failed`, error);
      }}
    >
      <Suspense fallback={<ModuleLoading name={module.displayName} />}>
        <ModuleEntry module={module} />
      </Suspense>
    </ModuleErrorBoundary>
  );
}

/**
 * Route element for everything under a module's basePath. Checks the feature
 * flag and permissions before any module code is downloaded.
 */
export function ModuleGate({ moduleId }: { moduleId: ModuleId }) {
  const { registry } = useShell();
  const access = useAccess();
  const module = registry.get(moduleId);
  if (!module) throw new Error(`Module "${moduleId}" is not registered.`);

  const availability = registry.availability(module, access);
  useDocumentTitle(module.displayName);

  switch (availability.status) {
    case 'disabled':
      return <ModuleDisabledPage module={module} flag={availability.flag} />;
    case 'forbidden':
      return <ModuleForbiddenPage module={module} missing={availability.missing} />;
    case 'available':
      return <LoadedModule module={module} />;
  }
}
