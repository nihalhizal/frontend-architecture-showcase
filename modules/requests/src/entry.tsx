import { EmptyState } from '@procura/ui';
import { Route, Routes } from 'react-router';
import { ApprovalsPage } from './ApprovalsPage.tsx';
import { DraftPage } from './DraftPage.tsx';
import { MyRequestsPage } from './MyRequestsPage.tsx';
import { RequestDetailPage } from './RequestDetailPage.tsx';

export default function RequestsModule() {
  return (
    <Routes>
      <Route index element={<MyRequestsPage />} />
      <Route path="draft" element={<DraftPage />} />
      <Route path="approvals" element={<ApprovalsPage />} />
      <Route path=":id" element={<RequestDetailPage />} />
      <Route
        path="*"
        element={<EmptyState icon="search" title="This requests page does not exist" />}
      />
    </Routes>
  );
}
