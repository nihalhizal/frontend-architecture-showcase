import type { Money } from '@procura/contracts';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const count = new Intl.NumberFormat('en-US');

export const formatMoney = (money: Money) => usd.format(money.amountMinor / 100);
export const formatCount = (value: number) => count.format(value);
export const formatLeadTime = (days: number) => (days === 1 ? '1 day' : `${String(days)} days`);
