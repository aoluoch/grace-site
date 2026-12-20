import { Menu, X } from "lucide-react";
import { Suspense, useState } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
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
import { TwoStep } from "./TwoStep";

const PRAYER: Role[] = ["prayer_team"];
const CONTENT: Role[] = ["content_manager"];
const SHOP: Role[] = ["store_manager"];
const FINANCE: Role[] = ["finance"];
const COMMS: Role[] = ["communications"];

const groups: { title: string; links: { label: string; to: string; roles: Role[] | null }[] }[] = [
  {
    title: "Workspace",
    links: [
      { label: "Overview", to: "/admin", roles: null },
      { label: "Ministry CMS", to: "/admin/content", roles: CONTENT },
      { label: "Requests", to: "/admin/requests", roles: [...PRAYER, ...CONTENT] },
      { label: "Professional help", to: "/admin/professional-help", roles: PRAYER },
      { label: "Appointments", to: "/admin/appointments", roles: PRAYER },
      { label: "Media", to: "/admin/media", roles: CONTENT },
      { label: "Events", to: "/admin/events", roles: CONTENT },
      { label: "GAM Shop", to: "/admin/shop", roles: SHOP },
      { label: "Finance", to: "/admin/finance", roles: FINANCE },
      { label: "Communications", to: "/admin/communications", roles: COMMS },
    ],
  },
  {
    title: "System",
    links: [
      { label: "Roles & permissions", to: "/admin/roles", roles: [] },
      { label: "Audit log", to: "/admin/audit", roles: [] },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate: () => void }) {
  const can = useCan();
  return (
    <nav aria-label="Administration" className="flex flex-col gap-3.5">
      <div onClick={onNavigate}>
        <ButtonLink to="/" variant="outline-light">View ministry website</ButtonLink>
      </div>
      {groups.map((group) => {
        const links = group.links.filter(({ roles }) => roles === null || can(roles));
        return links.length === 0 ? null : (
          <div key={group.title} className="flex flex-col gap-1.5">
            <p className="label-caps py-1 text-gold">{group.title}</p>
            {links.map(({ label, to }) => (
              <NavLink
                key={to}
                to={to}
                end={to === "/admin"}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `rounded-[5px] px-[9px] py-2.5 text-[13px] leading-[19px] ${
                    isActive ? "bg-gold font-bold text-navy" : "font-medium hover:bg-white/10"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </div>
        );
      })}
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
            <p className="text-[15px] leading-[22px] font-semibold">Administration</p>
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
                <Outlet />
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
