import { Badge } from '@procura/ui';
import { formatCount } from './format.ts';

export const LOW_STOCK_THRESHOLD = 20;

/** Stock as printed status: the text always carries the meaning, colour only reinforces it. */
export function StockBadge({ stock }: { stock: number }) {
  if (stock === 0) return <Badge tone="danger">Out of stock</Badge>;
  if (stock < LOW_STOCK_THRESHOLD) return <Badge tone="warning">Low · {formatCount(stock)}</Badge>;
  return <Badge tone="success">In stock · {formatCount(stock)}</Badge>;
}
