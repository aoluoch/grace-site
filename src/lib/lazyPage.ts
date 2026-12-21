import { type ComponentType, lazy } from "react";

const RELOADED = "grace-reloaded-for-update";

/**
 * Loads a page on demand. If its file is missing because the site was updated
 * while this tab was open, the tab reloads once to fetch the current version,
 * instead of showing an error.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- matches React.lazy
export function lazyPage<T extends ComponentType<any>>(load: () => Promise<{ default: T }>) {
  return lazy(() =>
    load().then(
      (page) => {
        sessionStorage.removeItem(RELOADED);
        return page;
      },
      (error: unknown) => {
        if (navigator.onLine && !sessionStorage.getItem(RELOADED)) {
          sessionStorage.setItem(RELOADED, "1");
          window.location.reload();
          return new Promise<never>(() => {});
        }
        throw error;
      },
    ),
  );
}
