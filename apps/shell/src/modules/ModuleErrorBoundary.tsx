import { ErrorState } from '@procura/ui';
import styles from '../pages/pages.module.css';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ModuleErrorBoundaryProps {
  moduleName: string;
  /** Called before the boundary re-renders its children after "Try again". */
  onReset: () => void;
  /** Error reporting hook; in this demo errors go to the console. */
  onError?: (error: unknown, info: ErrorInfo) => void;
  /** When this value changes (e.g. the pathname) a shown error is cleared. */
  resetKey?: string;
  children: ReactNode;
}

interface ModuleErrorBoundaryState {
  error: unknown;
}

/**
 * Contains a failing module (render error or a chunk that failed to load) so
 * the shell, navigation and other modules keep working.
 */
export class ModuleErrorBoundary extends Component<
  ModuleErrorBoundaryProps,
  ModuleErrorBoundaryState
> {
  override state: ModuleErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ModuleErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    this.props.onError?.(error, info);
  }

  override componentDidUpdate(previous: ModuleErrorBoundaryProps) {
    if (this.state.error !== null && previous.resetKey !== this.props.resetKey) {
      this.reset();
    }
  }

  private readonly reset = () => {
    this.props.onReset();
    this.setState({ error: null });
  };

  override render() {
    const { error } = this.state;
    if (error === null) return this.props.children;

    const detail = error instanceof Error ? error.message : 'An unknown error was thrown.';
    return (
      <div className={styles.statusPage}>
        <h1 className={styles.statusTitle}>{this.props.moduleName} stopped working</h1>
        <ErrorState
          title="The rest of the console is unaffected"
          description={detail}
          onRetry={this.reset}
        />
      </div>
    );
  }
}
