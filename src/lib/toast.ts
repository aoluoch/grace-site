import { useSyncExternalStore } from "react";

export type Tone = "success" | "info" | "warning" | "error";

export interface Toast {
  id: string;
  title: string;
  body?: string;
  tone: Tone;
  action?: { label: string; onClick: () => void };
  /** Milliseconds on screen. Null keeps it until it is dismissed. */
  duration: number | null;
}

let toasts: Toast[] = [];
const listeners = new Set<() => void>();
const publish = (next: Toast[]) => {
  toasts = next;
  listeners.forEach((notify) => notify());
};

/**
 * Shows a short message. Reusing an id replaces that message instead of
 * adding another, so repeated events never pile up.
 */
export function toast({
  id = crypto.randomUUID(),
  tone = "info",
  duration,
  ...rest
}: Omit<Toast, "id" | "tone" | "duration"> & Partial<Pick<Toast, "id" | "tone" | "duration">>): string {
  const item: Toast = {
    id,
    tone,
    // Errors and messages with a button stay longer, so there is time to act.
    duration: duration === undefined ? (rest.action || tone === "error" ? 10000 : 5000) : duration,
    ...rest,
  };
  publish([...toasts.filter((other) => other.id !== id), item].slice(-4));
  return id;
}

export const dismiss = (id: string) => publish(toasts.filter((item) => item.id !== id));

export const useToasts = () =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => toasts,
  );
