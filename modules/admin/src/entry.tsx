import { EmptyState } from '@procura/ui';
import { Route, Routes } from 'react-router';
import { EventLogPage } from './EventLogPage.tsx';
import { FlagsPage } from './FlagsPage.tsx';
import { PermissionsPage } from './PermissionsPage.tsx';

export default function AdminModule() {
  return (
    <Routes>
      <Route index element={<PermissionsPage />} />
      <Route path="flags" element={<FlagsPage />} />
      <Route path="events" element={<EventLogPage />} />
      <Route
        path="*"
        element={<EmptyState icon="search" title="This administration page does not exist" />}
      />
    </Routes>
  );
}
