import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { type ReactNode, useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { createPlatform } from '../platform.ts';
import { createMemoryStorage } from '../testing.ts';
import { useEvent, useFlag, usePermission, usePlatform, useSession } from './hooks.ts';
import { PlatformProvider } from './PlatformProvider.tsx';

afterEach(() => {
  cleanup();
});

function setup() {
  const platform = createPlatform({ storage: createMemoryStorage() });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <PlatformProvider platform={platform}>{children}</PlatformProvider>
  );
  return { platform, wrapper };
}

describe('platform hooks', () => {
  it('throws a helpful error outside the provider', () => {
    expect(() => renderHook(() => usePlatform())).toThrowError(/inside <PlatformProvider>/);
  });

  it('re-renders session and permission consumers when the role changes', () => {
    const { platform, wrapper } = setup();
    const { result } = renderHook(
      () => ({ session: useSession(), canApprove: usePermission('requests:approve') }),
      { wrapper },
    );
    expect(result.current.session.user.role).toBe('requester');
    expect(result.current.canApprove).toBe(false);

    act(() => {
      platform.session.switchRole('approver');
    });

    expect(result.current.session.user.name).toBe('Sam Ortiz');
    expect(result.current.canApprove).toBe(true);
  });

  it('re-renders flag consumers when a flag changes', () => {
    const { platform, wrapper } = setup();
    const { result } = renderHook(() => useFlag('module.admin'), { wrapper });
    expect(result.current).toBe(true);

    act(() => {
      platform.flags.setFlag('module.admin', false);
    });

    expect(result.current).toBe(false);
  });

  it('delivers events to mounted components with fresh state and unsubscribes on unmount', () => {
    const { platform, wrapper } = setup();

    function Cart() {
      const [lines, setLines] = useState<string[]>([]);
      useEvent('requests/item-added', (item) => {
        setLines([...lines, `${item.quantity}× ${item.name}`]);
      });
      return <output aria-label="cart">{lines.join(', ')}</output>;
    }

    const item = {
      productId: 'prd-1',
      sku: 'KS-100',
      unitPrice: { amountMinor: 1299, currency: 'USD' as const },
    };
    const { unmount } = render(<Cart />, { wrapper });

    act(() => {
      platform.events.emit('requests/item-added', { ...item, name: 'Desk lamp', quantity: 2 });
    });
    act(() => {
      platform.events.emit('requests/item-added', { ...item, name: 'Cable tray', quantity: 1 });
    });
    expect(screen.getByRole('status', { name: 'cart' })).toHaveTextContent(
      '2× Desk lamp, 1× Cable tray',
    );

    unmount();
    expect(platform.events.listenerCount('requests/item-added')).toBe(0);
  });
});
