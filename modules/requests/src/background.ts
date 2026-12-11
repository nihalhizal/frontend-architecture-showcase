import type { ModuleRuntime } from '@procura/contracts';

/**
 * Eager and tiny: listens for items sent from the catalog while the requests
 * screens may never have been opened. The API client loads only on first use.
 */
export function requestsBackground(runtime: ModuleRuntime): () => void {
  return runtime.events.on('requests/item-added', (item) => {
    const userId = runtime.currentUserId();
    void import('./api.ts')
      .then(({ requestsApi }) =>
        requestsApi.addLine(userId, { productId: item.productId, quantity: item.quantity }),
      )
      .then(
        (draft) => {
          const count = draft.lines.length;
          runtime.events.emit('notifications/toast', {
            tone: 'success',
            message: `Added ${String(item.quantity)} × ${item.name} to your draft request (${String(count)} ${count === 1 ? 'item' : 'items'}).`,
          });
        },
        (error: unknown) => {
          runtime.events.emit('notifications/toast', {
            tone: 'danger',
            message:
              error instanceof Error && error.name === 'ApiRequestError'
                ? `Could not add ${item.name}: ${error.message}`
                : `Could not add ${item.name} to your draft request.`,
          });
        },
      );
  });
}
