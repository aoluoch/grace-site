import { Component, type ReactNode } from "react";
import { SystemState } from "./SystemState";

/** Shows a friendly page if a screen fails to load or crashes. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <SystemState state={navigator.onLine ? "error" : "offline"} />;
  }
}
