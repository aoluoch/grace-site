import { Suspense, lazy } from "react";
import MaintenancePage from "./components/MaintenancePage.tsx";
import { isMaintenanceActive } from "./lib/maintenance.ts";

// Loaded lazily so the maintenance page doesn't pull in (or start) the whole site.
const Site = lazy(() => import("./Site.tsx"));

/** Shows the maintenance page instead of the site while maintenance mode is on. */
export default function Root() {
  if (isMaintenanceActive()) return <MaintenancePage />;
  return (
    <Suspense fallback={null}>
      <Site />
    </Suspense>
  );
}
