import { type ProductDetail, LINE_QUANTITY_MAX } from '@procura/contracts/api';
import { usePlatform } from '@procura/platform';
import { Button, TextField, useToast } from '@procura/ui';
import { type FormEvent, useState } from 'react';
import styles from './ProductDialog.module.css';

/**
 * Hands the item to whichever module owns purchase requests. The catalog
 * knows only the event contract, not the requests module; if nothing is
 * listening (the module is switched off) the visitor is told so.
 */
export function AddToRequest({ product }: { product: ProductDetail }) {
  const { events } = usePlatform();
  const toast = useToast();
  const [quantity, setQuantity] = useState(String(product.minOrderQuantity));
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = Number(quantity);
    if (!Number.isInteger(value) || value < product.minOrderQuantity || value > LINE_QUANTITY_MAX) {
      setError(
        `Enter a whole number from ${String(product.minOrderQuantity)} to ${String(LINE_QUANTITY_MAX)}.`,
      );
      return;
    }
    setError(null);
    if (events.listenerCount('requests/item-added') === 0) {
      toast.show({
        tone: 'warning',
        title: 'Purchase requests are unavailable right now',
        description: 'The item was not added. Try again once requests are switched back on.',
      });
      return;
    }
    events.emit('requests/item-added', {
      productId: product.id,
      sku: product.sku,
      name: product.name,
      unitPrice: product.unitPrice,
      quantity: value,
    });
  };

  return (
    <form className={styles.addForm} onSubmit={submit} noValidate>
      <TextField
        label={`Quantity (${product.unit})`}
        type="number"
        inputMode="numeric"
        min={product.minOrderQuantity}
        max={LINE_QUANTITY_MAX}
        step={1}
        className={styles.quantity}
        value={quantity}
        error={error}
        hint={
          product.minOrderQuantity > 1
            ? `Minimum order ${String(product.minOrderQuantity)}`
            : undefined
        }
        onChange={(event) => {
          setQuantity(event.target.value);
        }}
      />
      <Button type="submit" variant="primary" leadingIcon="plus">
        Add to draft request
      </Button>
    </form>
  );
}
