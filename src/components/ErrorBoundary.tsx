import { Component, type ReactNode } from "react";
import { SystemState } from "./SystemState";

/** Shows a friendly page if a screen fails to load or crashes. */
export class ErrorBoundary extends Component<
  { children: ReactNode; resetKey: string },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  /** A new page gets a fresh start, without rebuilding one that works. */
  componentDidUpdate(previous: { resetKey: string }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) {
      this.setState({ failed: false });
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <SystemState state={navigator.onLine ? "error" : "offline"} />;
  }
}
