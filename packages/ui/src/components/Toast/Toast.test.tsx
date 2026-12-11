import { act, fireEvent, renderHook, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../test/axe.ts';
import { type ToastApi, useToast } from './toast-context.ts';
import { ToastProvider } from './ToastProvider.tsx';

let api: ToastApi;

/** Mounts the provider and exposes its API the way a consumer would get it. */
function renderProvider() {
  const { result } = renderHook(() => useToast(), { wrapper: ToastProvider });
  api = result.current;
}

const politeRegion = () =>
  screen.getByRole('region', { name: 'Notifications' }).querySelector('[aria-live="polite"]')!;
const assertiveRegion = () =>
  screen.getByRole('region', { name: 'Notifications' }).querySelector('[aria-live="assertive"]')!;

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('throws a helpful error outside the provider', () => {
    vi.useRealTimers();
    expect(() => renderHook(() => useToast())).toThrowError(/inside <ToastProvider>/);
  });

  it('announces info toasts politely and errors assertively', () => {
    renderProvider();
    act(() => {
      api.show({ tone: 'success', title: 'Request REQ-0142 submitted' });
      api.show({ tone: 'danger', title: 'Could not load catalog' });
    });

    expect(
      within(politeRegion() as HTMLElement).getByText('Request REQ-0142 submitted'),
    ).toBeTruthy();
    expect(
      within(assertiveRegion() as HTMLElement).getByText('Could not load catalog'),
    ).toBeTruthy();
  });

  it('auto-dismisses after its duration but keeps danger toasts until closed', () => {
    renderProvider();
    act(() => {
      api.show({ tone: 'info', title: 'Draft saved', duration: 3000 });
      api.show({ tone: 'danger', title: 'Submit failed' });
    });

    act(() => {
      vi.advanceTimersByTime(3000);
    });

    expect(screen.queryByText('Draft saved')).not.toBeInTheDocument();
    expect(screen.getByText('Submit failed')).toBeInTheDocument();
  });

  it('pauses the timer while hovered', () => {
    renderProvider();
    act(() => {
      api.show({ title: 'Line added', duration: 2000 });
    });
    const toast = screen.getByText('Line added').closest('li')!;

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    fireEvent.mouseEnter(toast);
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('Line added')).toBeInTheDocument();

    fireEvent.mouseLeave(toast);
    act(() => {
      vi.advanceTimersByTime(499);
    });
    expect(screen.getByText('Line added')).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.queryByText('Line added')).not.toBeInTheDocument();
  });

  it('dismisses from the close button and caps visible toasts', () => {
    renderProvider();
    act(() => {
      for (let i = 1; i <= 6; i += 1) api.show({ title: `Toast ${String(i)}`, duration: null });
    });

    expect(screen.queryByText('Toast 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Toast 2')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Dismiss notification' })).toHaveLength(4);

    const toast = screen.getByText('Toast 6').closest('li')!;
    fireEvent.click(within(toast).getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('Toast 6')).not.toBeInTheDocument();
  });

  it('has no axe violations with toasts showing', async () => {
    vi.useRealTimers();
    renderProvider();
    act(() => {
      api.show({
        tone: 'warning',
        title: 'Low stock',
        description: '8 units left',
        duration: null,
      });
    });
    await expectNoA11yViolations(document.body);
  });
});
