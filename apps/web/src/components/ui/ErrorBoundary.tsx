"use client";

import { Component, createElement } from "react";
import type { ReactNode, ErrorInfo } from "react";

interface Props {
  children: ReactNode;
  /** Fallback UI shown when an error is caught */
  fallback?: ReactNode;
  /** Optional error handler (e.g., send to monitoring) */
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  resetKey: number;
}

/**
 * React error boundary.
 * Catches render errors in children and displays a fallback UI.
 * "Try again" forces a full remount of children via key change.
 */
export default class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, resetKey: 0 };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error("[ErrorBoundary]", error, info.componentStack);
    this.props.onError?.(error, info);
  }

  handleReset = () => {
    this.setState((prev) => ({
      hasError: false,
      error: null,
      resetKey: prev.resetKey + 1,
    }));
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex items-center justify-center p-8">
          <div className="bg-card rounded-xl p-6 border border-card-border text-center space-y-3 max-w-sm">
            <div className="text-danger text-lg font-bold">Something went wrong</div>
            <p className="text-muted text-sm">
              {this.state.error?.message ?? "An unexpected error occurred."}
            </p>
            <button
              onClick={this.handleReset}
              className="px-4 py-2 bg-accent text-accent-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity"
            >
              Try again
            </button>
          </div>
        </div>
      );
    }

    // Key change forces React to unmount + remount all children
    return createElement("div", { key: this.state.resetKey }, this.props.children);
  }
}
