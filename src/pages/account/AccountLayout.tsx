import { Suspense, useEffect } from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { useLoad } from "../../hooks/useLoad";
import { rows } from "../../lib/records";
import { signOut, useSession } from "../../lib/session";
import { supabase } from "../../lib/supabase";

const groups = [
  {
    title: "Ministry",
    links: [
      { label: "Overview", to: "/account" },
      { label: "Prayer & care", to: "/account/prayer" },
      { label: "Appointments", to: "/account/appointments" },
      { label: "My events", to: "/account/events" },
      { label: "Membership", to: "/account/membership" },
      { label: "Saved media", to: "/account/saved" },
    ],
  },
  {
    title: "Shop & giving",
    links: [
      { label: "Orders", to: "/account/orders" },
      { label: "Wishlist", to: "/wishlist" },
      { label: "Addresses", to: "/account/addresses" },
      { label: "Giving history", to: "/account/giving" },
    ],
  },
  {
    title: "Preferences",
    links: [
      { label: "Profile & security", to: "/account/profile" },
      { label: "Notifications", to: "/account/notifications" },
    ],
  },
];

const item =
  "block rounded-[5px] px-2.5 py-2.5 text-[13px] leading-[19px] whitespace-nowrap";

export default function AccountLayout() {
  const { status, session } = useSession();
  const { pathname } = useLocation();
  const user = session?.user.id ?? "";
  const staff = (useLoad(`staff-roles:${user}`, async () =>
    user ? (await rows<unknown[]>(supabase.from("staff_roles").select("role").eq("user_id", user))).length > 0 : false,
  ).data ?? false);

  // Keeps the current page's tab in view on phones.
  useEffect(() => {
    document
      .querySelector('#account-nav [aria-current="page"]')
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  if (status === "loading") return <div className="min-h-[60vh] bg-mist" aria-busy="true" />;
  if (status === "out") {
    return <Navigate to={`/login?next=${encodeURIComponent(pathname)}`} replace />;
  }
  return (
    <div className="flex-1 bg-mist">
      <div className="mx-auto grid max-w-[90rem] lg:grid-cols-[224px_1fr] xl:px-16">
        {/* Stays in place on larger screens while the page beside it scrolls. */}
        <aside className="sticky top-[var(--header,61px)] z-30 min-w-0 self-start border-b border-line bg-white px-4 py-3 lg:z-auto lg:h-[calc(100dvh-var(--header,61px))] lg:overflow-y-auto lg:border-b-0 lg:py-5">
          <p className="label-caps hidden text-muted lg:block">My Grace Arena</p>
          <p className="hidden py-2 font-serif text-[23px] leading-[26px] lg:block">My account</p>
          <nav id="account-nav" aria-label="Account" className="flex gap-1 overflow-x-auto lg:flex-col">
            {groups.map((group) => (
              <div key={group.title} className="flex gap-1 lg:flex-col">
                <p className="label-caps mt-2 hidden text-muted lg:block">{group.title}</p>
                {group.links.map(({ label, to }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === "/account"}
                    className={({ isActive }) =>
                      `${item} ${isActive ? "bg-soft-gold font-bold lg:bg-ivory" : "font-medium hover:bg-ivory"}`
                    }
                  >
                    {label}
                  </NavLink>
                ))}
              </div>
            ))}
            {staff && (
              <div className="flex gap-1 lg:flex-col">
                <p className="label-caps mt-2 hidden text-muted lg:block">Staff</p>
                <NavLink to="/admin" className={`${item} font-medium hover:bg-ivory`}>Staff workspace</NavLink>
              </div>
            )}
            <button type="button" onClick={() => signOut()} className={`${item} text-left font-medium hover:bg-ivory lg:mt-2`}>
              Sign out
            </button>
          </nav>
        </aside>
        <div className="flex min-w-0 flex-col gap-4 px-5 py-7 sm:px-7">
          <Suspense fallback={<div className="h-64" aria-busy="true" />}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
