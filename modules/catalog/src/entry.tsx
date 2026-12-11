import { EmptyState } from '@procura/ui';
import { Route, Routes } from 'react-router';
import { CatalogPage } from './CatalogPage.tsx';
import { ProductDialog } from './ProductDialog.tsx';

export default function CatalogModule() {
  return (
    <Routes>
      <Route element={<CatalogPage />}>
        <Route index element={null} />
        <Route path="items/:productId" element={<ProductDialog />} />
      </Route>
      <Route
        path="*"
        element={<EmptyState icon="search" title="This catalog page does not exist" />}
      />
    </Routes>
  );
}
