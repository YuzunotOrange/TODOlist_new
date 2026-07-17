"use client";

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

// One rendering error must not white-screen the whole app: show a
// receipt-styled error sheet with a reload action instead. Persisted data is
// untouched — reload resumes from the last committed state.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error("TO DONE render error:", error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <main className="boot error-sheet">
        <div className="encouragement-paper">
          <h1>TO DONE</h1>
          <p>SOMETHING WENT WRONG. YOUR RECORDS ARE SAFE.</p>
          <button className="reapprove-button" onClick={() => window.location.reload()}>
            RELOAD
          </button>
        </div>
      </main>
    );
  }
}
