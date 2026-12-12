import { Component } from 'react';

// Error boundaries must be class components.
class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('App crashed:', error, info.componentStack);
  }

  handleRetry = () => this.setState({ error: null });

  render() {
    if (this.state.error) {
      return (
        <div
          role="alert"
          className="mx-auto mt-16 max-w-md rounded border border-red-700 bg-white p-6 text-slate-900"
        >
          <h1 className="text-xl font-bold">Something went wrong</h1>
          <p className="mt-2">{this.state.error.message}</p>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn btn-primary" onClick={this.handleRetry}>
              Try again
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => window.location.reload()}
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
