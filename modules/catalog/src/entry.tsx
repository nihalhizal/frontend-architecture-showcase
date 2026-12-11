import { useFlag } from '@procura/platform';
import { EmptyState, SectionHeader } from '@procura/ui';
import { Route, Routes } from 'react-router';
import { SimulatedCatalogCrash } from './errors.ts';

function CatalogHome() {
  const crash = useFlag('demo.crash-catalog');
  if (crash) {
    throw new SimulatedCatalogCrash(
      'The catalog module crashed while rendering (simulated by the demo.crash-catalog flag).',
    );
  }
  return (
    <>
      <SectionHeader
        tone="catalog"
        title="Product catalog"
        description="Supplier items for Kestrel Supply Co. All data is synthetic."
      />
      <EmptyState
        icon="catalog"
        title="Catalog screens are not built yet"
        description="This module is registered, access-checked and lazy-loaded by the shell. Its screens arrive in the next build phase."
      />
    </>
  );
}

export default function CatalogModule() {
  return (
    <Routes>
      <Route index element={<CatalogHome />} />
      <Route
        path="*"
        element={<EmptyState icon="search" title="This catalog page does not exist" />}
      />
    </Routes>
  );
}
