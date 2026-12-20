/**
 * Scheduled maintenance mode settings.
 *
 * While active, the whole site is replaced by a full-screen maintenance page.
 * Toggle with VITE_MAINTENANCE_MODE ("true" / "false"); it is on by default.
 * Optional overrides:
 *   VITE_MAINTENANCE_MESSAGE  - custom text for the page
 *   VITE_MAINTENANCE_START    - ISO date/time the maintenance starts (shown on the page)
 *   VITE_MAINTENANCE_END      - ISO date/time it ends; the site reopens on the next load after this
 */
const env = import.meta.env;

function parseDate(value: string | undefined) {
  if (!value?.trim()) return null;
  const date = new Date(value.trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

export const maintenanceConfig = {
  enabled: env.VITE_MAINTENANCE_MODE?.trim() !== "false",
  title: "Scheduled Maintenance",
  message:
    env.VITE_MAINTENANCE_MESSAGE?.trim() ||
    "Our website is currently undergoing scheduled maintenance so we can serve you better. The site is temporarily unavailable, so please check back shortly.",
  start: parseDate(env.VITE_MAINTENANCE_START),
  end: parseDate(env.VITE_MAINTENANCE_END),
};

/** True when the maintenance page should replace the site (checked once at load). */
export function isMaintenanceActive(now = Date.now()) {
  const { enabled, end } = maintenanceConfig;
  if (!enabled) return false;
  return !(end && now > end.getTime());
}
