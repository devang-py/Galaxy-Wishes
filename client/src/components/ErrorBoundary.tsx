import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  inline?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ui error]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  private handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const title = this.props.fallbackTitle ?? 'Something went wrong';
    const message =
      this.props.fallbackMessage ??
      'An unexpected error occurred. Try again or reload the page.';

    return (
      <div className={this.props.inline ? 'error-boundary error-boundary--inline' : 'error-boundary'}>
        <div className="panel error-boundary__card">
          <h1>{title}</h1>
          <p className="muted-text">{message}</p>
          <div className="error-boundary__actions">
            <button type="button" className="btn btn--primary" onClick={this.handleReset}>
              Try again
            </button>
            <button type="button" className="btn btn--ghost" onClick={this.handleReload}>
              Reload page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
