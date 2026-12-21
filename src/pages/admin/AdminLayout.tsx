import {
  Boxes,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  ExternalLink,
  FileText,
  Film,
  HeartHandshake,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Mail,
  Menu,
  Package,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Tags,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import { Suspense, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import { Logo } from "../../components/Logo";
import { SystemState } from "../../components/SystemState";
import { PageHeader } from "../../components/ui/PageHeader";
import { Button, ButtonLink } from "../../components/ui/Button";
import { useLoad } from "../../hooks/useLoad";
import { usePageMeta } from "../../hooks/usePageMeta";
import { rows } from "../../lib/records";
import { signOut, useSession } from "../../lib/session";
import { type Role, ROLES, RolesContext, useCan } from "../../lib/staff";
import { supabase } from "../../lib/supabase";
import { allows, rolesForPath } from "../../lib/adminAccess";
import { crumbsFor } from "../../lib/adminCrumbs";
import { TwoStep } from "./TwoStep";

const PRAYER: Role[] = ["prayer_team"];
const CONTENT: Role[] = ["content_manager"];
const SHOP: Role[] = ["store_manager"];
const FINANCE: Role[] = ["finance"];
const COMMS: Role[] = ["communications"];

interface AdminLink {
  label: string;
  to: string;
  icon: LucideIcon;
  /** null: every staff member. An empty list: super admins only. */
  roles: Role[] | null;
  /** Pages inside this one, shown indented beneath it. */
  children?: Omit<AdminLink, "roles" | "children">[];
}

const groups: { title: string; links: AdminLink[] }[] = [
  {
    title: "Start",
    links: [{ label: "Overview", to: "/admin", icon: LayoutDashboard, roles: null }],
  },
  {
    title: "Church & care",
    links: [
      { label: "Requests", to: "/admin/requests", icon: Inbox, roles: [...PRAYER, ...CONTENT] },
      { label: "Professional help", to: "/admin/professional-help", icon: HeartHandshake, roles: PRAYER },
      { label: "Appointments", to: "/admin/appointments", icon: CalendarClock, roles: PRAYER },
      { label: "Events", to: "/admin/events", icon: CalendarDays, roles: CONTENT },
      { label: "Media", to: "/admin/media", icon: Film, roles: CONTENT },
      { label: "Ministry CMS", to: "/admin/content", icon: FileText, roles: CONTENT },
    ],
  },
  {
    title: "GAM Shop",
    links: [
      {
        label: "Shop overview",
        to: "/admin/shop",
        icon: Store,
        roles: SHOP,
        children: [
          { label: "Products", to: "/admin/shop/products", icon: Package },
          { label: "Categories", to: "/admin/shop/categories", icon: Tags },
          { label: "Stock", to: "/admin/shop/stock", icon: Boxes },
          { label: "Orders", to: "/admin/shop/orders", icon: ShoppingCart },
          { label: "Reviews", to: "/admin/shop/reviews", icon: Star },
          { label: "Import products", to: "/admin/shop/import", icon: Upload },
          { label: "Store settings", to: "/admin/shop/settings", icon: Settings },
        ],
      },
    ],
  },
  {
    title: "Giving & messages",
    links: [
      { label: "Finance", to: "/admin/finance", icon: Wallet, roles: FINANCE },
      { label: "Communications", to: "/admin/communications", icon: Mail, roles: COMMS },
    ],
  },
  {
    title: "System",
    links: [
      { label: "Roles & permissions", to: "/admin/roles", icon: ShieldCheck, roles: [] },
      { label: "Audit log", to: "/admin/audit", icon: ScrollText, roles: [] },
    ],
  },
];

const allLinks = groups.flatMap((group) => group.links);

/** Shown when a page belongs to another role, such as one opened from a shared link. */
function NotYourArea() {
  usePageMeta("Not part of your role");
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-line bg-white p-6">
      <h1 className="font-serif text-[26px] leading-tight">This page is not part of your role</h1>
      <p className="text-sm leading-[22px] text-muted">
        Ask a super admin if you need access. The menu shows everything your role can open.
      </p>
      <div><ButtonLink to="/admin">Back to the overview</ButtonLink></div>
    </div>
  );
}

const linkStyle = (isActive: boolean, nested = false) =>
  `flex items-center gap-2.5 rounded-[5px] px-[9px] ${nested ? "py-2 text-[12.5px]" : "py-2.5 text-[13px]"} leading-[19px] ${
    isActive ? "bg-gold font-bold text-navy" : "font-medium text-white/90 hover:bg-white/10 hover:text-white"
  }`;

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const can = useCan();
  return (
    <nav aria-label="Administration" className="flex flex-col gap-4">
      {groups.map((group) => {
        const links = group.links.filter(({ roles }) => roles === null || can(roles));
        return links.length === 0 ? null : (
          <div key={group.title} className="flex flex-col gap-1">
            <p className="label-caps px-[9px] py-1 text-gold">{group.title}</p>
            <ul className="flex flex-col gap-0.5">
              {links.map(({ label, to, icon: Icon, children }) => (
                <li key={to}>
                  <NavLink to={to} end={to === "/admin" || Boolean(children)} onClick={onNavigate} className={({ isActive }) => linkStyle(isActive)}>
                    <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
                    {label}
                  </NavLink>
                  {children && (
                    <ul className="mt-0.5 ml-[17px] flex flex-col gap-0.5 border-l border-white/15 pl-2">
                      {children.map((child) => (
                        <li key={child.to}>
                          <NavLink to={child.to} onClick={onNavigate} className={({ isActive }) => linkStyle(isActive, true)}>
                            <child.icon size={15} strokeWidth={1.8} aria-hidden="true" />
                            {child.label}
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      <div onClick={onNavigate} className="border-t border-white/15 pt-4">
        <ButtonLink to="/" variant="outline-light" icon={ExternalLink}>View ministry website</ButtonLink>
      </div>
    </nav>
  );
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const crumbs = crumbsFor(pathname);
  return (
    <nav aria-label="You are here" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-[13px] leading-[19px]">
        {crumbs.map(({ label, to }, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={to} className={`flex min-w-0 items-center gap-1 ${last ? "" : "hidden sm:flex"}`}>
              {index > 0 && <ChevronRight size={14} aria-hidden="true" className={`shrink-0 text-muted ${last ? "hidden sm:block" : ""}`} />}
              {last ? (
                <span aria-current="page" className="truncate font-semibold">{label}</span>
              ) : (
                <Link to={to} className="truncate text-muted underline-offset-4 hover:text-navy hover:underline">{label}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Workspace({ roles }: { roles: Role[] }) {
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  return (
    <RolesContext value={roles}>
      <div className="min-h-screen bg-mist lg:grid lg:grid-cols-[224px_1fr]">
        {/* The menu stays in place while the work area scrolls. */}
        <aside className="bg-navy px-4 py-4 text-white lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto lg:py-[22px]">
          <div className="flex items-center justify-between border-muted lg:mb-4 lg:border-b lg:pb-3.5">
            <Logo dark />
            <button
              type="button"
              onClick={() => setMenu((open) => !open)}
              aria-expanded={menu}
              aria-label="Administration menu"
              className="flex size-11 items-center justify-center lg:hidden"
            >
              {menu ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
          <div className={`${menu ? "block pt-4" : "hidden"} lg:block`}>
            <Sidebar onNavigate={() => setMenu(false)} />
          </div>
        </aside>
        <div className="min-w-0">
          <div className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-2.5 lg:px-7">
            <Breadcrumbs />
            <div className="flex items-center gap-4">
              <p className="hidden text-xs text-muted sm:block">
                {roles.map((role) => ROLES[role].label).join(", ")}
              </p>
              <Button variant="text" onClick={() => signOut()}>
                Sign out
              </Button>
            </div>
          </div>
          <main id="main" className="flex flex-col gap-[17px] px-5 py-6 lg:px-7">
            <ErrorBoundary resetKey={pathname}>
              <Suspense fallback={<div className="h-64" aria-busy="true" />}>
                {allows(roles, rolesForPath(pathname, allLinks)) ? <Outlet /> : <NotYourArea />}
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>
      </div>
    </RolesContext>
  );
}

function AccessDenied() {
  usePageMeta("Access denied");
  return (
    <div className="min-h-screen bg-white">
      <PageHeader eyebrow="Grace Arena" title="Access denied" intro="This account does not have permission to view this page." />
      <div className="container-page flex flex-wrap gap-2 py-10">
        <ButtonLink to="/account">Go to my account</ButtonLink>
        <ButtonLink to="/" variant="outline">Back to home</ButtonLink>
      </div>
    </div>
  );
}

const waiting = <div className="min-h-screen bg-mist" aria-busy="true" />;

export default function AdminLayout() {
  const { status, session } = useSession();
  const { pathname } = useLocation();
  const user = session?.user.id ?? "";
  const access = useLoad(`staff:${user}`, async () => {
    if (!user) return { roles: [] as Role[], verified: false };
    const [roles, level] = await Promise.all([
      rows<{ role: Role }[]>(supabase.from("staff_roles").select("role").eq("user_id", user)),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);
    return {
      roles: roles.map(({ role }) => role),
      verified: level.data?.currentLevel === "aal2",
    };
  });

  if (status === "loading") return waiting;
  if (status === "out") {
    return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  }
  if (access.status === "loading") return waiting;
  // A failed check still keeps people out, but says what really happened.
  if (!access.data) return <SystemState state={navigator.onLine ? "error" : "offline"} />;
  if (access.data.roles.length === 0) return <AccessDenied />;
  if (!access.data.verified) return <TwoStep onVerified={access.reload} />;
  return <Workspace roles={access.data.roles} />;
}
