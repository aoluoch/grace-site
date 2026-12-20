import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { loadContent } from "../lib/content";
import { ErrorBoundary } from "./ErrorBoundary";
import { Footer } from "./Footer";
import { Navbar } from "./Navbar";

/** Starts each page at the top, or at the section named in the address. */
function ScrollToPosition() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname, hash]);
  return null;
}

/** Fetches what most visits need next, once the page has settled. */
function useWarmContent() {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      for (const type of ["events", "hero", "care", "membership"] as const) {
        loadContent(type).catch(() => undefined);
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, []);
}

export function Layout() {
  const { pathname } = useLocation();
  const account = pathname === "/account" || pathname.startsWith("/account/");
  useWarmContent();
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-[5px] bg-gold px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className={`flex flex-1 flex-col outline-none ${account ? "bg-mist" : ""}`}>
        {/* The current page stays on screen until the next one is ready. */}
        <ErrorBoundary resetKey={pathname}>
          <Suspense fallback={<div className="min-h-[60vh] bg-ivory" aria-busy="true" />}>
            <Outlet />
            <ScrollToPosition />
          </Suspense>
        </ErrorBoundary>
      </main>
      {/* The account area works like an app: its menu stays put and has no footer. */}
      {!account && <Footer />}
    </div>
  );
}
