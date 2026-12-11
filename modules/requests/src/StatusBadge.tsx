import type { RequestStatus } from '@procura/contracts/api';
import { Badge } from '@procura/ui';
import { STATUS_LABELS } from './status.ts';

export function StatusBadge({ status }: { status: RequestStatus }) {
  const tone = status === 'approved' ? 'success' : status === 'rejected' ? 'danger' : 'warning';
  return <Badge tone={tone}>{STATUS_LABELS[status]}</Badge>;
}
