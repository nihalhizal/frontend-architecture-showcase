import type { Money } from '@procura/contracts';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const count = new Intl.NumberFormat('en-US');
const date = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' });
const dateTime = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });

export const formatMoney = (money: Money) => usd.format(money.amountMinor / 100);
export const formatCount = (value: number) => count.format(value);
/** Calendar dates (yyyy-mm-dd) are formatted in UTC so they never shift a day. */
export const formatDate = (iso: string) =>
  date.format(new Date(iso.length === 10 ? `${iso}T00:00:00Z` : iso));
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));
export const plural = (value: number, word: string) =>
  `${formatCount(value)} ${word}${value === 1 ? '' : 's'}`;
