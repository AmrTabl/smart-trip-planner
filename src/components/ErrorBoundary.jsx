import { Component } from 'react';

// Catches render errors in the tree below and shows a recovery fallback
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="m-8 rounded border border-red-700 bg-white p-6 dark:bg-slate-800"
      >
        <h1 className="text-xl font-bold">Something went wrong</h1>
        <p className="my-2">{this.state.error.message}</p>
        <button
          type="button"
          className="btn-primary"
          onClick={() => this.setState({ error: null })}
        >
          Try again
        </button>
      </div>
    );
  }
}
