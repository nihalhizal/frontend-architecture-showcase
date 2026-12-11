import { EmptyState, SectionHeader } from '@procura/ui';
import { Route, Routes } from 'react-router';

function Pending({ title, description }: { title: string; description: string }) {
  return (
    <>
      <SectionHeader tone="requests" title={title} description={description} />
      <EmptyState
        icon="requests"
        title="Request screens are not built yet"
        description="This module is registered, access-checked and lazy-loaded by the shell. Its screens arrive in a later build phase."
      />
    </>
  );
}

export default function RequestsModule() {
  return (
    <Routes>
      <Route
        index
        element={
          <Pending title="My requests" description="Drafts and submitted purchase requests." />
        }
      />
      <Route
        path="approvals"
        element={<Pending title="Approvals" description="Requests waiting for your decision." />}
      />
      <Route
        path="*"
        element={<EmptyState icon="search" title="This requests page does not exist" />}
      />
    </Routes>
  );
}
