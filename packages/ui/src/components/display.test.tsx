import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../test/axe.ts';
import { Badge } from './Badge/Badge.tsx';
import { EmptyState, ErrorState, Skeleton } from './Feedback/Feedback.tsx';
import { ICON_NAMES } from './Icon/icon-paths.tsx';
import { Icon } from './Icon/Icon.tsx';
import { SectionHeader } from './SectionHeader/SectionHeader.tsx';
import { Spinner } from './Spinner/Spinner.tsx';

describe('Icon', () => {
  it('is decorative by default and named when labelled', () => {
    render(
      <>
        <Icon name="search" data-testid="decorative" />
        <Icon name="alert" label="Warning" />
      </>,
    );
    expect(screen.getByTestId('decorative')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('img', { name: 'Warning' })).toBeInTheDocument();
  });

  it('renders every icon in the set', () => {
    const { container } = render(
      <>
        {ICON_NAMES.map((name) => (
          <Icon key={name} name={name} />
        ))}
      </>,
    );
    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(ICON_NAMES.length);
    svgs.forEach((svg) => {
      expect(svg.childElementCount).toBeGreaterThan(0);
    });
  });
});

describe('status and feedback', () => {
  it('states badge status in text', () => {
    render(
      <Badge tone="warning" icon="alert">
        Low stock · 8
      </Badge>,
    );
    expect(screen.getByText('Low stock · 8')).toBeInTheDocument();
  });

  it('announces a labelled spinner and hides a bare one', () => {
    const { container } = render(
      <>
        <Spinner label="Loading catalog" />
        <Spinner />
      </>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Loading catalog');
    expect(container.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
  });

  it('keeps skeletons out of the accessibility tree', () => {
    const { container } = render(<Skeleton width="8rem" />);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders an empty state with a next action', () => {
    render(
      <EmptyState
        icon="inbox"
        title="No requests yet"
        description="Add items from the catalog to start a draft request."
        action={<button type="button">Browse catalog</button>}
      />,
    );
    expect(screen.getByText('No requests yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Browse catalog' })).toBeInTheDocument();
  });

  it('announces errors and offers a retry', async () => {
    const onRetry = vi.fn();
    render(
      <ErrorState
        title="Could not load the catalog"
        description="The server did not respond."
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the catalog');
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});

describe('SectionHeader', () => {
  it('renders the requested heading level with its index-tab code', () => {
    render(
      <>
        <SectionHeader tone="catalog" code="FAC" title="Facilities & maintenance" />
        <SectionHeader tone="requests" level={2} title="Draft request" aside="3 lines" />
      </>,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Facilities & maintenance' }),
    ).toBeInTheDocument();
    expect(screen.getByText('FAC')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Draft request' })).toBeInTheDocument();
  });

  it('has no axe violations as a page section', async () => {
    const { container } = render(
      <main>
        <SectionHeader
          tone="admin"
          code="ADM"
          title="Feature flags"
          description="Changes apply immediately for this browser."
        />
        <EmptyState icon="flag" title="No overrides" />
      </main>,
    );
    await expectNoA11yViolations(container);
  });
});
