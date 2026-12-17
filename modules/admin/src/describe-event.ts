import { type AppEventType, ROLE_LABELS } from '@procura/contracts';
import type { LoggedEvent } from '@procura/platform';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Who talks to whom, as documented on the event contract. */
export const EVENT_ROUTES: Readonly<Record<AppEventType, string>> = {
  'requests/item-added': 'Catalog → Requests',
  'requests/submitted': 'Requests → anyone',
  'session/role-changed': 'Platform → anyone',
  'session/expired': 'Platform → anyone',
  'notifications/toast': 'Any module → Shell',
};

/** One readable line per event, for the admin event log. */
export function describeEvent(event: LoggedEvent): string {
  switch (event.type) {
    case 'requests/item-added':
      return `${String(event.payload.quantity)} × ${event.payload.name} (${event.payload.sku}) sent to the draft request`;
    case 'requests/submitted':
      return `${event.payload.requestId} submitted: ${String(event.payload.itemCount)} item(s), ${usd.format(event.payload.total.amountMinor / 100)}`;
    case 'session/role-changed':
      return `Role changed from ${ROLE_LABELS[event.payload.previousRole]} to ${ROLE_LABELS[event.payload.role]}`;
    case 'session/expired':
      return event.payload.reason === 'idle'
        ? 'Session ended after inactivity'
        : 'Session ended: the refresh token was refused';
    case 'notifications/toast':
      return `Toast (${event.payload.tone}): ${event.payload.message}`;
  }
}
