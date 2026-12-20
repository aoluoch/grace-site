import { createContext, useContext } from "react";

export type Role =
  | "super_admin"
  | "prayer_team"
  | "store_manager"
  | "finance"
  | "content_manager"
  | "communications";

export const ROLES: Record<Role, { label: string; can: string; cannot: string }> = {
  super_admin: {
    label: "Super admin",
    can: "Everything, including roles and the audit log",
    cannot: "Cannot edit or delete audit history",
  },
  prayer_team: {
    label: "Prayer team",
    can: "Prayer, counselling, testimonies and appointments",
    cannot: "No store, finance or staff access",
  },
  content_manager: {
    label: "Content manager",
    can: "Media, events, visits, membership and testimonies",
    cannot: "No prayer, counselling or appointment access",
  },
  communications: {
    label: "Communications",
    can: "Email and SMS campaigns to people who opted in",
    cannot: "Cannot see the list of addresses, or prayer and care records",
  },
  store_manager: {
    label: "Store manager",
    can: "Products, stock, orders, reviews and store settings",
    cannot: "No prayer or counselling access",
  },
  finance: {
    label: "Finance",
    can: "Payments, giving and sales exports",
    cannot: "No prayer or counselling access",
  },
};

export const RolesContext = createContext<Role[]>([]);

/**
 * Whether to show a section. This only tidies the screen: the database makes
 * the real decision on every read and change.
 */
export function useCan() {
  const roles = useContext(RolesContext);
  return (allowed: Role[]) =>
    roles.includes("super_admin") || allowed.some((role) => roles.includes(role));
}
