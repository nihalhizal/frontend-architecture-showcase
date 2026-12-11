import { PRESERVE_FOCUS_STATE } from '@procura/contracts';
import { usePermission } from '@procura/platform';
import { Button, Dialog, ErrorState, Skeleton } from '@procura/ui';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { AddToRequest } from './AddToRequest.tsx';
import { ApiRequestError, catalogApi, catalogKeys } from './api.ts';
import { formatLeadTime, formatMoney } from './format.ts';
import styles from './ProductDialog.module.css';
import { catalogModule } from './manifest.ts';
import { StockBadge } from './StockBadge.tsx';

/**
 * Item detail as a URL-addressable dialog over the list: deep links work and
 * closing returns to the same filtered, paged list.
 */
export function ProductDialog() {
  const { productId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const canRequest = usePermission('requests:create');
  const product = useQuery({
    queryKey: catalogKeys.product(productId),
    queryFn: ({ signal }) => catalogApi.product(productId, signal),
    retry: (failureCount, error) =>
      !(error instanceof ApiRequestError && error.status === 404) && failureCount < 1,
  });

  const close = () => {
    const search = searchParams.toString();
    void navigate(
      { pathname: catalogModule.basePath, search: search ? `?${search}` : '' },
      { state: PRESERVE_FOCUS_STATE },
    );
  };

  const notFound = product.error instanceof ApiRequestError && product.error.status === 404;
  const title = product.data?.name ?? (notFound ? 'Item not found' : 'Loading item…');

  return (
    <Dialog
      open
      size="md"
      title={title}
      description={product.data ? `${product.data.sku} · ${product.data.supplier.name}` : undefined}
      onOpenChange={(open) => {
        if (!open) close();
      }}
      actions={
        <Button variant={canRequest ? 'secondary' : 'primary'} onClick={close}>
          Back to catalog
        </Button>
      }
    >
      {product.isPending && (
        <div className={styles.loading} role="status" aria-label="Loading item details">
          <Skeleton width="40%" />
          <Skeleton />
          <Skeleton width="70%" />
        </div>
      )}
      {product.isError &&
        (notFound ? (
          <p>This item is no longer in the catalog. It may have been removed by the supplier.</p>
        ) : (
          <ErrorState
            title="Could not load this item"
            description={product.error.message}
            retrying={product.isFetching}
            onRetry={() => {
              void product.refetch();
            }}
          />
        ))}
      {product.data && (
        <div className={styles.detail}>
          <div className={styles.priceRow}>
            <p className={styles.price}>
              {formatMoney(product.data.unitPrice)}
              <span className={styles.per}> / {product.data.unit}</span>
            </p>
            <StockBadge stock={product.data.stock} />
          </div>
          <p className={styles.description}>{product.data.description}</p>
          <dl className={styles.specs}>
            <div>
              <dt>Supplier</dt>
              <dd>{product.data.supplier.name}</dd>
            </div>
            <div>
              <dt>Lead time</dt>
              <dd>{formatLeadTime(product.data.leadTimeDays)}</dd>
            </div>
            {product.data.specs
              .filter((spec) => spec.label !== 'Lead time')
              .map((spec) => (
                <div key={spec.label}>
                  <dt>{spec.label}</dt>
                  <dd>{spec.value}</dd>
                </div>
              ))}
          </dl>
          {canRequest && <AddToRequest product={product.data} />}
        </div>
      )}
    </Dialog>
  );
}
