import { REQUEST_STATUSES, type RequestStatus } from '@procura/contracts/api';

export const STATUS_LABELS: Readonly<Record<RequestStatus, string>> = {
  pending: 'Pending approval',
  approved: 'Approved',
  rejected: 'Rejected',
};

export function parseStatus(value: string | null): RequestStatus | undefined {
  return (REQUEST_STATUSES as readonly (string | null)[]).includes(value)
    ? (value as RequestStatus)
    : undefined;
}
