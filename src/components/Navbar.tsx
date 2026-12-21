import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, ChevronDown, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useCart } from "../lib/cart";
import { YOUTUBE_CHANNEL } from "../lib/siteContent";
import { HOME_LINK, inGroup, LEGAL_LINKS, SITE_MAP, type SiteGroup } from "../lib/siteMap";
import { Logo } from "./Logo";
import { ButtonLink } from "./ui/Button";

/** The Give button has its own place in the header, so it is not repeated in the menu bar. */
const MENU_GROUPS = SITE_MAP.filter(({ to }) => to !== "/giving");

const iconButton =
  "flex size-11 items-center justify-center rounded-[5px] transition-colors hover:bg-mist";

function CartLink() {
  const count = useCart().reduce((sum, { quantity }) => sum + quantity, 0);
  return (
    <Link
      to="/cart"
      className={`relative ${iconButton}`}
      aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart"}
    >
      <ShoppingBag size={20} aria-hidden="true" />
      {count > 0 && (
        <span aria-hidden="true" className="absolute top-1 right-0.5 min-w-[18px] rounded-full bg-wine px-1 text-center text-[11px] leading-[18px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const { pathname, search } = useLocation();
  const here = `${pathname}${search}`;
  const row = (current: boolean) =>
    `flex min-h-11 items-center gap-3 rounded-[5px] px-2 text-[15px] ${current ? "bg-mist font-bold" : "font-medium hover:bg-mist"}`;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className={`${iconButton} xl:hidden`} aria-label="Open menu">
        <Menu size={20} aria-hidden="true" />
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-50 overflow-y-auto bg-ivory px-5 pt-4 pb-10 text-navy"
        >
          <div className="flex items-center justify-between">
            <Dialog.Title className="label-caps text-muted">Grace Arena / Menu</Dialog.Title>
            <Dialog.Close className={iconButton} aria-label="Close menu">
              <X size={20} aria-hidden="true" />
            </Dialog.Close>
          </div>
          <nav aria-label="Main" className="mt-2 flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: HOME_LINK.label, to: HOME_LINK.to, icon: HOME_LINK.icon },
                { label: "My account", to: "/account", icon: User },
                { label: "Search", to: "/search", icon: Search },
              ].map(({ label, to, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={close}
                  className="flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border border-line bg-white text-[13px] font-semibold"
                >
                  <Icon size={20} strokeWidth={1.65} aria-hidden="true" />
                  {label}
                </Link>
              ))}
            </div>
            <div className="flex flex-col">
              {SITE_MAP.map((group) => (
                <details key={group.to} open={inGroup(group, pathname)} className="group border-b border-line">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-base font-semibold [&::-webkit-details-marker]:hidden">
                    <group.icon size={20} strokeWidth={1.65} aria-hidden="true" />
                    <span className="flex-1">{group.label}</span>
                    <ChevronDown size={18} aria-hidden="true" className="transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="grid pb-3 pl-8 sm:grid-cols-2">
                    {group.links.map(({ label, to }) => (
                      <li key={to}>
                        <Link to={to} onClick={close} aria-current={here === to ? "page" : undefined} className={row(here === to)}>
                          <span className="flex-1">{label}</span>
                          <ArrowRight size={15} aria-hidden="true" className="text-muted" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-[13px] text-muted">
              {LEGAL_LINKS.filter(({ to }) => to !== "/search").map(({ label, to }) => (
                <li key={to}><Link to={to} onClick={close} className="underline-offset-4 hover:underline">{label}</Link></li>
              ))}
            </ul>
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** One heading in the desktop menu bar, opening a panel of its pages. */
function MenuGroup({ group, open, onOpen, onClose }: { group: SiteGroup; open: boolean; onOpen: () => void; onClose: () => void }) {
  const { pathname, search } = useLocation();
  const here = `${pathname}${search}`;
  const panelId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const leaving = useRef<number | undefined>(undefined);
  const current = inGroup(group, pathname);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (!wrapper.current?.contains(event.target as Node)) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open, onClose]);

  const hoverable = () => window.matchMedia("(hover: hover)").matches;

  return (
    <div
      ref={wrapper}
      className="relative"
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || !hoverable()) return;
        window.clearTimeout(leaving.current);
        onOpen();
      }}
      onPointerLeave={(event) => {
        if (event.pointerType !== "mouse") return;
        leaving.current = window.setTimeout(onClose, 180);
      }}
      onBlur={(event) => {
        if (!wrapper.current?.contains(event.relatedTarget as Node)) onClose();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => (open ? onClose() : onOpen())}
        className={`flex items-center gap-1 py-3 text-[13px] leading-[19px] font-semibold whitespace-nowrap underline-offset-8 hover:underline ${
          current ? "underline decoration-gold decoration-2" : ""
        }`}
      >
        {group.label}
        <ChevronDown size={14} aria-hidden="true" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      <div
        id={panelId}
        hidden={!open}
        className="absolute top-full left-1/2 z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 pt-2"
      >
        <ul className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-white p-2 shadow-[0_12px_32px_rgba(20,36,60,0.14)]">
          {group.links.map(({ label, to, note }) => (
            <li key={to}>
              <Link
                to={to}
                onClick={onClose}
                aria-current={here === to ? "page" : undefined}
                className={`flex flex-col gap-0.5 rounded-[5px] px-3 py-2.5 hover:bg-mist focus-visible:bg-mist ${here === to ? "bg-mist" : ""}`}
              >
                <span className="text-[13px] leading-[19px] font-bold">{label}</span>
                {note && <span className="text-xs leading-[17px] text-muted">{note}</span>}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function DesktopMenu() {
  const [open, setOpen] = useState<string | null>(null);
  const { pathname } = useLocation();
  const [shownFor, setShownFor] = useState(pathname);
  // Close any open panel when the page changes.
  if (shownFor !== pathname) {
    setShownFor(pathname);
    setOpen(null);
  }
  return (
    <nav aria-label="Main" className="hidden items-center gap-4 xl:flex 2xl:gap-[23px]">
      <NavLink
        to="/"
        end
        className={({ isActive }) =>
          `py-3 text-[13px] leading-[19px] font-semibold whitespace-nowrap underline-offset-8 hover:underline ${
            isActive ? "underline decoration-gold decoration-2" : ""
          }`
        }
      >
        {HOME_LINK.label}
      </NavLink>
      {MENU_GROUPS.map((group) => (
        <MenuGroup
          key={group.to}
          group={group}
          open={open === group.to}
          onOpen={() => setOpen(group.to)}
          onClose={() => setOpen((value) => (value === group.to ? null : value))}
        />
      ))}
    </nav>
  );
}

/** Lets sticky panels below the header know how tall it is. */
function useHeaderHeight() {
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = header.current;
    if (!element) return;
    const publish = () =>
      document.documentElement.style.setProperty("--header", `${element.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return header;
}

export function Navbar() {
  const header = useHeaderHeight();
  return (
    <>
      <div className="bg-navy text-xs leading-[17px] text-white">
        <div className="container-page flex items-center justify-between gap-4 py-2">
          <p className="font-medium">
            <span className="sm:hidden">Welcome to Grace Arena Kenya</span>
            <span className="hidden sm:inline">GRACE ARENA KENYA / Bungoma Road, Nairobi</span>
          </p>
          <a
            href={`${YOUTUBE_CHANNEL}/live`}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 font-semibold underline-offset-4 hover:underline"
          >
            Watch live <span aria-hidden="true">↗</span>
            <span className="sr-only"> on YouTube (opens in a new tab)</span>
          </a>
        </div>
      </div>
      <header ref={header} className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="container-page flex items-center justify-between gap-4 py-2.5">
          <Logo />
          <DesktopMenu />
          <div className="flex items-center gap-0.5">
            <Link to="/search" className={iconButton} aria-label="Search">
              <Search size={20} aria-hidden="true" />
            </Link>
            {/* On phones the account link is in the menu, to leave room for the cart. */}
            <div className="hidden sm:block">
              <Link to="/account" className={iconButton} aria-label="My account">
                <User size={20} aria-hidden="true" />
              </Link>
            </div>
            <CartLink />
            <div className="hidden lg:block">
              <ButtonLink to="/giving">Give</ButtonLink>
            </div>
            <MobileMenu />
          </div>
        </div>
      </header>
    </>
  );
}
