import type { Role } from "./staff";

export interface AccessLink {
  to: string;
  /** null: every staff member. An empty list: super admins only. */
  roles: Role[] | null;
  children?: { to: string }[];
}

/**
 * The roles an admin address belongs to, from the same list as the menu, so a
 * page typed into the address bar is held to the same rule as its menu link.
 * Pages inside a section, such as one order, follow that section. Addresses
 * not in the list return null and fall through to "not found".
 */
export function rolesForPath(pathname: string, links: AccessLink[]): Role[] | null {
  const path = pathname.replace(/\/+$/, "") || "/";
  let best: { length: number; roles: Role[] | null } | null = null;
  for (const link of links) {
    for (const to of [link.to, ...(link.children ?? []).map((child) => child.to)]) {
      // The overview matches only itself; every other page also covers what is inside it.
      const matches = to === "/admin" ? path === to : path === to || path.startsWith(`${to}/`);
      if (matches && (!best || to.length > best.length)) best = { length: to.length, roles: link.roles };
    }
  }
  return best ? best.roles : null;
}

/** Whether someone with these roles may open a page that needs `needed`. */
export const allows = (roles: Role[], needed: Role[] | null) =>
  needed === null || roles.includes("super_admin") || needed.some((role) => roles.includes(role));
