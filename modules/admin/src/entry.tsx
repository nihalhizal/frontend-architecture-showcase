import { EmptyState, SectionHeader } from '@procura/ui';
import { Route, Routes } from 'react-router';

function Pending({ title, description }: { title: string; description: string }) {
  return (
    <>
      <SectionHeader tone="admin" title={title} description={description} />
      <EmptyState
        icon="admin"
        title="Administration screens are not built yet"
        description="This module is registered, access-checked and lazy-loaded by the shell. Its screens arrive in a later build phase."
      />
    </>
  );
}

export default function AdminModule() {
  return (
    <Routes>
      <Route
        index
        element={
          <Pending
            title="Roles & permissions"
            description="What each demo role is allowed to do."
          />
        }
      />
      <Route
        path="flags"
        element={
          <Pending title="Feature flags" description="Switch modules on or off for this browser." />
        }
      />
      <Route
        path="*"
        element={<EmptyState icon="search" title="This administration page does not exist" />}
      />
    </Routes>
  );
}
