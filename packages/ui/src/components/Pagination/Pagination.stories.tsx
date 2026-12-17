import { useState } from 'react';
import preview from '../../../.storybook/preview.tsx';
import { Pagination } from './Pagination.tsx';

function PaginationDemo({ total, disabled = false }: { total: number; disabled?: boolean }) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  return (
    <Pagination
      page={page}
      pageSize={pageSize}
      total={total}
      totalPages={Math.max(1, Math.ceil(total / pageSize))}
      onPageChange={setPage}
      pageSizeOptions={[10, 25, 50]}
      onPageSizeChange={(size) => {
        setPageSize(size);
        setPage(1);
      }}
      itemLabel="items"
      disabled={disabled}
    />
  );
}

const meta = preview.meta({ title: 'Navigation/Pagination', component: Pagination });

export const ManyPages = meta.story({ render: () => <PaginationDemo total={1240} /> });
export const SinglePage = meta.story({ render: () => <PaginationDemo total={7} /> });
export const Disabled = meta.story({ render: () => <PaginationDemo total={1240} disabled /> });
